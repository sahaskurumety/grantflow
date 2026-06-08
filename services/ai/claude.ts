import { createAnthropic } from "@ai-sdk/anthropic"
import { streamText, generateText } from "ai"
import { assertEnv } from "@/lib/utils"
import type { ContextBundle } from "@/lib/types"

let anthropic: ReturnType<typeof createAnthropic> | null = null

function getAnthropicClient() {
  if (!anthropic) {
    anthropic = createAnthropic({
      apiKey: assertEnv("ANTHROPIC_API_KEY"),
    })
  }
  return anthropic
}

const MODEL = "claude-opus-4-7"

export function streamGrantSection(
  sectionTitle: string,
  context: ContextBundle,
  userInstruction?: string
) {
  const system = `You are an expert grant writer assisting a university researcher.
Write in a professional, precise academic style — no marketing language.
Ground every claim in the provided context. Do not fabricate citations.
Format output in LaTeX-compatible markdown (use $...$ for inline math, $$...$$ for display math).`

  const prompt = buildPrompt(sectionTitle, context, userInstruction)

  return streamText({
    model: getAnthropicClient()(MODEL),
    system,
    prompt,
    temperature: 0.3,
  })
}

function buildPrompt(
  sectionTitle: string,
  context: ContextBundle,
  userInstruction?: string
): string {
  const pubSummary = context.relevant_publications
    .slice(0, 5)
    .map((p) => `- ${p.title} (${p.year ?? "n/a"}, ${p.venue ?? "n/a"})`)
    .join("\n")

  return `
## RFP Section: ${sectionTitle}
${context.rfp_section.content}

### Requirements
${context.rfp_section.requirements.map((r) => `- ${r}`).join("\n")}

### Researcher Background
${context.researcher_bio}

### Relevant Publications
${pubSummary}

### Researcher Capabilities (from Grant Index)
${context.capability_chunks.join("\n\n")}

${userInstruction ? `### Additional Instructions\n${userInstruction}` : ""}

---
Write the "${sectionTitle}" section now. Be concise and specific. Respect any page limits.
`.trim()
}

// ── Research Persona ──────────────────────────────────────────────────────────

export async function generateResearchPersona(
  papers: Array<{ title: string; year: number | null; venue: string | null; origin?: "orcid" | "manual" }>,
): Promise<string> {
  const orcidPapers  = papers.filter(p => !p.origin || p.origin === "orcid")
  const manualPapers = papers.filter(p => p.origin === "manual")

  const formatList = (ps: typeof papers) =>
    ps.slice(0, 15)
      .map(p => `- ${p.title}${p.year ? ` (${p.year})` : ""}${p.venue ? `, ${p.venue}` : ""}`)
      .join("\n")

  const sections: string[] = []
  if (orcidPapers.length > 0)  sections.push(`ORCID-verified publications:\n${formatList(orcidPapers)}`)
  if (manualPapers.length > 0) sections.push(`Google Scholar import:\n${formatList(manualPapers)}`)

  const { text } = await generateText({
    model: getAnthropicClient()(MODEL),
    system: `You are a research analyst. Reply with exactly one sentence — no preamble, no quotation marks.`,
    prompt: `Based on ALL of the following publications, write a single unified research persona sentence.
Format: Specialist in [primary field] with a focus on [specific area, method, or application].

${sections.join("\n\n")}`,
    temperature: 0.3,
    maxOutputTokens: 120,
  })

  return text.trim()
}

// ── Persona from active capability chunks ─────────────────────────────────────

export async function generatePersonaFromChunks(chunks: string[]): Promise<string> {
  const sample = chunks
    .slice(0, 24)
    .map((c, i) => `${i + 1}. ${c}`)
    .join("\n")

  const { text } = await generateText({
    model: getAnthropicClient()(MODEL),
    system: `You are a research analyst. Reply with exactly one sentence — no preamble, no quotation marks.`,
    prompt: `Based on these active capability chunks from a researcher's grant index, write a single unified research persona sentence.
Format: Specialist in [primary field] with a focus on [specific area, method, or application].

Chunks:
${sample}`,
    temperature: 0.3,
    maxOutputTokens: 120,
  })

  return text.trim()
}

// ── Capability Chunk Extraction ───────────────────────────────────────────────

export async function extractCapabilityChunks(
  pubs: Array<{ title: string; venue: string | null; year: number | null }>,
): Promise<string[][]> {
  const list = pubs
    .map((p, i) =>
      `${i}: "${p.title}"${p.year ? ` (${p.year})` : ""}${p.venue ? `, ${p.venue}` : ""}`
    )
    .join("\n")

  const { text } = await generateText({
    model: getAnthropicClient()(MODEL),
    system: "You are a research profile analyst. Reply ONLY with valid JSON. No markdown fences, no explanation.",
    prompt: `For each publication below, write exactly 2 capability statements describing the researcher's specific expertise.
Each statement: one sentence, precise technical language, starting with "Expert in", "Develops", "Specialist in", "Applies", or similar active phrase.

Publications:
${list}

Return a JSON array with exactly ${pubs.length} sub-arrays (one per publication, in order):
[["capability 1", "capability 2"], ["capability 1", "capability 2"], ...]`,
    temperature: 0.2,
    maxOutputTokens: 1024,
  })

  // Strip accidental markdown fences before parsing
  const cleaned = text.trim().replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "")

  try {
    const parsed = JSON.parse(cleaned) as unknown
    if (!Array.isArray(parsed)) {
      throw new Error(`Expected JSON array, got ${typeof parsed}. Raw: ${cleaned.slice(0, 300)}`)
    }
    return parsed.map(item =>
      Array.isArray(item)
        ? (item as unknown[]).filter((c): c is string => typeof c === "string")
        : []
    )
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    // Throw so the caller can emit the raw text to the stream for debugging
    throw new Error(`extractCapabilityChunks parse failed: ${reason}`)
  }
}
