import { createClient } from "@/lib/supabase/server"
import { embedText } from "@/services/ai/embeddings"
import type { ContextBundle, RFPSection } from "@/lib/types"
import type { Researcher, Publication } from "@/lib/types"

const TOP_K = 8
const TOP_PUBS = 5

export async function buildContextBundle(
  rfpSection: RFPSection,
  researcher: Researcher,
  publications: Publication[]
): Promise<ContextBundle> {
  const supabase = await createClient()

  const queryEmbedding = await embedText(
    `${rfpSection.title}\n${rfpSection.content}\n${rfpSection.requirements.join(" ")}`
  )

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: chunks, error } = await (supabase as any).rpc("match_grant_index", {
    query_embedding: queryEmbedding,
    researcher_id: researcher.id,
    match_count: TOP_K,
  }) as { data: Array<{ capability_chunk: string }> | null; error: { message: string } | null }

  if (error) throw new Error(`RAG retrieval failed: ${error.message}`)

  const rankedPubs = await rankPublications(queryEmbedding, publications)

  return {
    rfp_section: rfpSection,
    capability_chunks: (chunks ?? []).map((c) => c.capability_chunk),
    researcher_bio: formatBio(researcher),
    relevant_publications: rankedPubs.slice(0, TOP_PUBS).map((p) => ({
      title: p.title,
      abstract: p.abstract ?? "",
      year: p.year,
      venue: p.venue,
    })),
  }
}

function formatBio(researcher: Researcher): string {
  const parts = [researcher.display_name]
  if (researcher.institution) parts.push(researcher.institution)
  if (researcher.department) parts.push(researcher.department)
  return parts.join(", ")
}

async function rankPublications(
  queryEmbedding: number[],
  publications: Publication[]
): Promise<Publication[]> {
  const withScores = publications.map((pub) => {
    const pubEmbedding = pub.embedding ? JSON.parse(pub.embedding) as number[] : null
    const score = pubEmbedding ? cosineSimilarity(queryEmbedding, pubEmbedding) : 0
    return { pub, score }
  })

  return withScores
    .sort((a, b) => b.score - a.score)
    .map((x) => x.pub)
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0
  let dot = 0, normA = 0, normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] ** 2
    normB += b[i] ** 2
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}
