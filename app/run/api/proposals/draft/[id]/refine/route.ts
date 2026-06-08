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

interface RefineBody {
  instruction?: string
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id: grantId } = await ctx.params

  const body = await req.json().catch(() => null) as RefineBody | null
  const instruction = body?.instruction?.trim() ?? ""
  if (!instruction) {
    return NextResponse.json({ error: "instruction required" }, { status: 400 })
  }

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
    .select("grant_title, grant_agency, grant_number, grant_close_date, content")
    .eq("researcher_id", researcher.id)
    .eq("grant_id", grantId)
    .maybeSingle()
  if (!proposal) {
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 })
  }

  const existingDraft = ((proposal.content ?? {}) as { draft?: string }).draft ?? ""
  if (!existingDraft) {
    return NextResponse.json(
      { error: "No existing draft to refine — generate one first" },
      { status: 400 },
    )
  }

  // Same DNA context as the original generation
  let chunks: string[] = []
  try {
    const queryText = `${proposal.grant_title} · ${proposal.grant_agency ?? ""}`
    const matched   = await matchActiveChunks(supabase, researcher.id, queryText, 10)
    chunks = matched.map(c => c.capability_chunk)
  } catch (err) {
    console.error("[refine api] matchActiveChunks failed:", err)
  }

  const system = `You are an expert grant writer revising a research proposal.
Apply the user's revision instruction precisely. Preserve all sections that the
instruction does not target — do not silently rewrite untouched content.
Maintain a professional academic style. Ground every claim in the researcher's
provided capabilities. Format output in LaTeX-compatible markdown
(use $...$ for inline math, $$...$$ for display math).`

  const personaBlock = researcher.research_persona
    ? researcher.research_persona
    : "(no synthesized persona yet)"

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

### Active Capability Chunks (Researcher DNA)
${chunksBlock}

---
## EXISTING DRAFT
${existingDraft}

---
## REVISION INSTRUCTION
${instruction}

---
Return the complete revised draft. Preserve untouched sections verbatim.
Apply the instruction surgically — change only what's asked. Do not add a
preamble or explanation; output is the new draft only.`

  const result = streamText({
    model:       getAnthropicClient()(DRAFT_MODEL),
    system,
    prompt,
    temperature: 0.3,
  })

  return result.toTextStreamResponse()
}
