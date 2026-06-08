import { type NextRequest, NextResponse } from "next/server"
import { createAnthropic } from "@ai-sdk/anthropic"
import { streamText } from "ai"
import { createClient } from "@/lib/supabase/server"
import { matchActiveChunks } from "@/services/rag/match-chunks"
import { assertEnv } from "@/lib/utils"

let anthropic: ReturnType<typeof createAnthropic> | null = null

function getAnthropicClient() {
  if (!anthropic) {
    anthropic = createAnthropic({
      apiKey: assertEnv("ANTHROPIC_API_KEY"),
    })
  }
  return anthropic
}

const DRAFT_MODEL = "claude-sonnet-4-6"

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id: grantId } = await ctx.params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id, research_persona, display_name, institution, department")
    .eq("user_id", user.id)
    .maybeSingle()
  if (!researcher) {
    return NextResponse.json({ error: "Researcher profile not found" }, { status: 404 })
  }

  const { data: proposal } = await supabase
    .from("proposals")
    .select("grant_title, grant_agency, grant_number, grant_close_date")
    .eq("researcher_id", researcher.id)
    .eq("grant_id", grantId)
    .maybeSingle()
  if (!proposal) {
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 })
  }

  // Pull top-k active capability chunks for this grant
  let chunks: string[] = []
  try {
    const queryText = `${proposal.grant_title} · ${proposal.grant_agency ?? ""}`
    const matched   = await matchActiveChunks(supabase, researcher.id, queryText, 10)
    chunks = matched.map(c => c.capability_chunk)
  } catch (err) {
    console.error("[draft api] matchActiveChunks failed:", err)
  }

  const system = `You are an expert grant writer assisting a university researcher.
Write in a professional, precise academic style — no marketing language.
Ground every claim in the provided researcher context. Do not fabricate citations.
Format output in LaTeX-compatible markdown (use $...$ for inline math, $$...$$ for display math).`

  const personaBlock = researcher.research_persona
    ? researcher.research_persona
    : "(no synthesized persona yet — infer from the capability chunks below)"

  const chunksBlock = chunks.length > 0
    ? chunks.map((c, i) => `${i + 1}. ${c}`).join("\n")
    : "(no active capability chunks indexed)"

  const prompt = `## Grant Opportunity
Title:       ${proposal.grant_title}
Agency:      ${proposal.grant_agency ?? "—"}
Number:      ${proposal.grant_number ?? "—"}
Close Date:  ${proposal.grant_close_date ?? "—"}

## Researcher
Name:        ${researcher.display_name}
${researcher.institution ? `Institution: ${researcher.institution}` : ""}
${researcher.department  ? `Department:  ${researcher.department}`  : ""}

### Research Persona
${personaBlock}

### Active Capability Chunks (Researcher DNA, top-${chunks.length})
${chunksBlock}

---
Write a complete first draft proposal for this grant, structured in these sections:

1. **Specific Aims** — 2–3 concrete aims with measurable outcomes.
2. **Background & Significance** — why the problem matters, prior art, gap.
3. **Research Strategy** — approach, methods, preliminary data alluded to from the capability chunks.
4. **Innovation** — what is genuinely novel about the approach.
5. **Investigator Qualifications** — drawn directly from the researcher's capabilities; cite specific chunks.

Be specific. Reference the researcher's actual capabilities — never generalize. Match the
agency's typical proposal style. Aim for ~700–1,000 words total.`

  const result = streamText({
    model:       getAnthropicClient()(DRAFT_MODEL),
    system,
    prompt,
    temperature: 0.4,
  })

  return result.toTextStreamResponse()
}
