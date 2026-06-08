import { cacheLife } from "next/cache"

// ── Public types ─────────────────────────────────────────────────────────────

export interface GrantOpportunity {
  id: string
  opportunityId: number | null   // raw numeric API id, used for grants.gov detail URL
  opportunityNumber: string
  opportunityTitle: string
  agencyCode: string
  openDate: string
  closeDate: string
  awardCeiling: number | null
}

export interface GrantsFeedResult {
  grants: GrantOpportunity[]
  totalCount: number
}

// ── Raw grants.gov response (confirmed against live API 2026-04-30) ───────────
// Endpoint: apply07.grants.gov/grantsws/rest/opportunities/search
// Fields use short names: number, title — not opportunityNumber/opportunityTitle.
// awardCeiling is not returned in summary results.

interface RawHit {
  id?: number | string
  number?: string
  title?: string
  agencyCode?: string
  openDate?: string
  closeDate?: string
}

interface GrantsGovResponse {
  oppHits?: RawHit[]
  hitCount?: number
}

const ENDPOINT  = "https://apply07.grants.gov/grantsws/rest/opportunities/search"
const PAGE_SIZE = 25

// ── Cached fetcher ────────────────────────────────────────────────────────────

export async function fetchGrantsFeed(page = 1): Promise<GrantsFeedResult> {
  "use cache"
  cacheLife("hours")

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

  if (!res.ok) {
    const body = await res.text()
    console.error(
      `[grants/feed] HTTP ${res.status} ${res.statusText}\n` +
      `  URL:          ${ENDPOINT}\n` +
      `  Content-Type: ${res.headers.get("content-type") ?? "unknown"}\n` +
      `  Body:         ${body.slice(0, 500)}${body.length > 500 ? "…" : ""}`
    )
    throw new Error(`grants.gov API ${res.status}: ${res.statusText}`)
  }

  const rawText = await res.text()
  let json: GrantsGovResponse
  try {
    json = JSON.parse(rawText) as GrantsGovResponse
  } catch {
    console.error(
      `[grants/feed] JSON parse failed\n` +
      `  Content-Type: ${res.headers.get("content-type") ?? "unknown"}\n` +
      `  Body:         ${rawText.slice(0, 500)}${rawText.length > 500 ? "…" : ""}`
    )
    throw new Error("grants.gov returned non-JSON response (see server log)")
  }

  const hits       = json.oppHits ?? []
  const totalCount = json.hitCount ?? hits.length

  return {
    totalCount,
    grants: hits.map<GrantOpportunity>((h, i) => ({
      id:                String(h.id ?? i),
      opportunityId:     h.id != null ? (Number(h.id) || null) : null,
      opportunityNumber: h.number     ?? "—",
      opportunityTitle:  h.title      ?? "Untitled",
      agencyCode:        h.agencyCode ?? "—",
      openDate:          h.openDate   ?? "—",
      closeDate:         h.closeDate  || "—",  // empty string → "—"
      awardCeiling:      null,                  // not in summary endpoint
    })),
  }
}
