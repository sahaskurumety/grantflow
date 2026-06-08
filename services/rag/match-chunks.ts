import type { SupabaseClient } from "@supabase/supabase-js"
import { embedText } from "@/services/ai/embeddings"
import type { Database } from "@/lib/types/database"

export interface MatchedChunk {
  id:               string
  capability_chunk: string
  source_title:     string | null
  score:            number
}

function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na  += a[i] * a[i]
    nb  += b[i] * b[i]
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb))
}

// Pull active chunks for the researcher and rank them against the query in JS.
// The previous match_grant_index RPC path was unreliable: PostgREST serialised
// the JS number[] as a plain JSON array, and the implicit cast to vector(1024)
// silently produced zero hits.
export async function matchActiveChunks(
  supabase:     SupabaseClient<Database>,
  researcherId: string,
  query:        string,
  topK = 8,
): Promise<MatchedChunk[]> {
  const queryEmbedding = await embedText(query)

  const { data, error } = await supabase
    .from("grant_index")
    .select("id, capability_chunk, source_title, embedding")
    .eq("researcher_id", researcherId)
    .eq("is_active", true)
    .not("embedding", "is", null)

  if (error) {
    console.error("[match-chunks] grant_index query failed:", error.message)
    return []
  }
  if (!data || data.length === 0) return []

  const scored: MatchedChunk[] = []
  for (const c of data) {
    if (!c.embedding) continue
    try {
      const vec = JSON.parse(c.embedding) as number[]
      scored.push({
        id:               c.id,
        capability_chunk: c.capability_chunk,
        source_title:     c.source_title,
        score:            cosine(queryEmbedding, vec),
      })
    } catch {
      continue
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
}
