import { unstable_cache } from "next/cache"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { embedBatch } from "@/services/ai/embeddings"
import { assertEnv } from "@/lib/utils"
import type { GrantOpportunity } from "@/services/grants/feed"
import type { Database } from "@/lib/types/database"

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ScoredGrant extends GrantOpportunity {
  alignmentScore: number | null  // 0–100, null = no publications indexed
}

export interface ScoredFeedResult {
  grants: ScoredGrant[]
  totalCount: number
}

// ── Internal: raw grants.gov shape (mirrors feed.ts RawHit) ──────────────────

interface RawHit {
  id?: number | string
  number?: string
  title?: string
  agencyCode?: string
  openDate?: string
  closeDate?: string
}

const ENDPOINT  = "https://apply07.grants.gov/grantsws/rest/opportunities/search"
const PAGE_SIZE = 25

// ── Helpers ───────────────────────────────────────────────────────────────────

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

// ── Layer 1: publication vectors — keyed by researcher ────────────────────────
// Invalidated when the researcher re-syncs (next cache miss writes fresh data).

const getPubVectors = unstable_cache(
  async (researcherId: string): Promise<number[][]> => {
    // Service role bypasses RLS — safe here because we key by researcherId
    // and the cache is server-only.
    const supabase = createSupabaseClient<Database>(
      assertEnv("NEXT_PUBLIC_SUPABASE_URL"),
      assertEnv("SUPABASE_SERVICE_ROLE_KEY"),
    )
    const { data } = await supabase
      .from("publications")
      .select("embedding")
      .eq("researcher_id", researcherId)
      .not("embedding", "is", null)

    if (!data) return []
    return data
      .map(p => {
        if (!p.embedding) return null
        try { return JSON.parse(p.embedding) as number[] }
        catch   { return null }
      })
      .filter((v): v is number[] => v !== null)
  },
  ["pub-vectors"],
  { revalidate: 3600, tags: ["pub-vectors"] },
)

// ── Layer 2: grant embeddings — keyed by page, not researcher-specific ────────
// Fetches the live feed and embeds all titles in one Voyage batch call.
// Kept separate so different researchers share the same grant vectors.

const getGrantVectors = unstable_cache(
  async (page: number): Promise<{
    grants: GrantOpportunity[]
    totalCount: number
    vectors: number[][]
  }> => {
    const startRecordNum = (page - 1) * PAGE_SIZE

    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword: "science",
        oppStatuses: "posted",
        startRecordNum,
        rows: PAGE_SIZE,
      }),
    })
    if (!res.ok) throw new Error(`grants.gov ${res.status}: ${res.statusText}`)

    const json = await res.json() as { oppHits?: RawHit[]; hitCount?: number }
    const hits       = json.oppHits ?? []
    const totalCount = json.hitCount ?? hits.length

    const grants: GrantOpportunity[] = hits.map((h, i) => ({
      id:                String(h.id ?? i),
      opportunityId:     h.id != null ? (Number(h.id) || null) : null,
      opportunityNumber: h.number     ?? "—",
      opportunityTitle:  h.title      ?? "Untitled",
      agencyCode:        h.agencyCode ?? "—",
      openDate:          h.openDate   ?? "—",
      closeDate:         h.closeDate  || "—",
      awardCeiling:      null,
    }))

    const texts   = grants.map(g => `${g.opportunityTitle} · ${g.agencyCode}`)
    const vectors = grants.length > 0 ? await embedBatch(texts) : []

    return { grants, totalCount, vectors }
  },
  ["grant-vectors"],
  { revalidate: 3600, tags: ["grant-vectors"] },
)

// ── Layer 3: scored results — keyed by researcher + page ──────────────────────

export const scoreGrantsForResearcher = unstable_cache(
  async (researcherId: string, page: number): Promise<ScoredFeedResult> => {
    const [{ grants, totalCount, vectors }, pubVectors] = await Promise.all([
      getGrantVectors(page),
      getPubVectors(researcherId),
    ])

    if (pubVectors.length === 0) {
      return {
        totalCount,
        grants: grants.map(g => ({ ...g, alignmentScore: null })),
      }
    }

    const scored = grants
      .map((g, i) => {
        const gv   = vectors[i]
        const best = Math.max(...pubVectors.map(pv => cosine(gv, pv)))
        return { ...g, alignmentScore: Math.round(Math.max(0, best) * 100) }
      })
      .sort((a, b) => (b.alignmentScore ?? 0) - (a.alignmentScore ?? 0))

    return { totalCount, grants: scored }
  },
  ["grant-alignment-scores"],
  { revalidate: 3600, tags: ["grant-alignment-scores"] },
)
