import Link from "next/link"
import { redirect } from "next/navigation"
import { ExternalLink, AlertCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { scoreGrantsForResearcher } from "@/services/rag/scoring"
import type { ScoredGrant } from "@/services/rag/scoring"
import RefreshButton from "./refresh-button"
import DraftProposalButton from "./draft-proposal-button"

export const dynamic = "force-dynamic"

// ── Helpers ───────────────────────────────────────────────────────────────────

const PAGE_SIZE = 25

const AGENCY_COLOR: Record<string, string> = {
  NSF:   "text-blue-400",
  NIH:   "text-green-400",
  DARPA: "text-red-400",
  DOE:   "text-yellow-400",
  AFOSR: "text-purple-400",
  HHS:   "text-emerald-400",
  NASA:  "text-cyan-400",
  USDA:  "text-lime-400",
  DHS:   "text-rose-400",
  ED:    "text-orange-400",
}

function scoreColor(score: number | null) {
  if (score === null)  return "text-zinc-600"
  if (score >= 70)     return "text-green-400"
  if (score >= 50)     return "text-yellow-400"
  return "text-zinc-500"
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function GrantsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const params = await searchParams
  const page   = Math.max(1, parseInt(params.page ?? "1", 10) || 1)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!researcher) redirect("/profile")

  let grants: ScoredGrant[] = []
  let totalCount = 0

  try {
    const result = await scoreGrantsForResearcher(researcher.id, page)
    grants     = result.grants
    totalCount = result.totalCount
  } catch {
    // Show empty state — feed or embedding service unavailable
  }

  const synced = grants.some(g => g.alignmentScore !== null)
  const start  = (page - 1) * PAGE_SIZE + 1
  const end    = Math.min(page * PAGE_SIZE, totalCount)
  const hasPrev = page > 1
  const hasNext = end < totalCount

  const navBtn      = "flex items-center px-3 py-1 border text-[11px] uppercase tracking-[0.12em] font-mono transition-colors"
  const activeNav   = `${navBtn} border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200`
  const disabledNav = `${navBtn} border-zinc-800 text-zinc-700 cursor-not-allowed`

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold text-foreground">Grant Discovery</h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Grant opportunities ranked by alignment with your research DNA
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RefreshButton />
          <span className="font-mono text-[10px] text-muted-foreground border border-border px-2 py-1">
            FY 2026
          </span>
        </div>
      </div>

      {/* ORCID not synced banner */}
      {!synced && grants.length > 0 && (
        <div className="border border-zinc-700 bg-zinc-900/50 px-4 py-3 flex items-center gap-3">
          <AlertCircle className="w-4 h-4 text-yellow-500 shrink-0" />
          <p className="text-[11px] text-zinc-400">
            Sync your ORCID to score these grants against your publication history.{" "}
            <Link href="/profile" className="text-accent hover:underline">
              Go to Profile →
            </Link>
          </p>
        </div>
      )}

      {grants.length === 0 ? (
        <div className="border border-zinc-800 flex flex-col items-center gap-3 py-12 text-center">
          <AlertCircle className="w-5 h-5 text-zinc-600" />
          <p className="text-xs text-muted-foreground max-w-xs">
            Could not load grants. The feed or scoring service may be temporarily unavailable.
          </p>
        </div>
      ) : (
        <div className="border border-zinc-800">
          {/* Header row */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 bg-zinc-950">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              US Federal Grant Feed
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {synced ? "sorted by alignment" : `${grants.length} opportunities`}
            </span>
          </div>

          {/* Column headers */}
          <div className="grid grid-cols-[150px_1fr_80px_70px_100px_110px] gap-2 px-4 py-1.5 border-b border-zinc-800 bg-zinc-950">
            {(["Grant ID", "Title", "Agency", "Match", "Close Date", ""] as const).map((h, i) => (
              <span key={i} className="text-[10px] uppercase tracking-[0.1em] text-zinc-600 font-semibold">
                {h}
              </span>
            ))}
          </div>

          {/* Rows */}
          <div>
            {grants.map((g, i) => {
              const detailUrl = g.opportunityId
                ? `https://www.grants.gov/search-results-detail/${g.opportunityId}`
                : undefined

              return (
                <div
                  key={g.id}
                  className={[
                    "grid grid-cols-[150px_1fr_80px_70px_100px_110px] gap-2 px-4 py-2 items-center",
                    "border-b border-zinc-800 last:border-b-0 group",
                    i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]",
                  ].join(" ")}
                >
                  <span className="font-mono text-[11px] text-accent truncate pr-2">
                    {g.opportunityNumber}
                  </span>
                  <a
                    href={detailUrl}
                    target={detailUrl ? "_blank" : undefined}
                    rel={detailUrl ? "noopener noreferrer" : undefined}
                    className="flex items-center gap-2 min-w-0 pr-4 hover:text-accent transition-colors"
                  >
                    <span className="text-xs text-foreground truncate group-hover:text-zinc-100">
                      {g.opportunityTitle}
                    </span>
                    {detailUrl && (
                      <ExternalLink className="w-3 h-3 text-zinc-600 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </a>
                  <span className={`font-mono text-[11px] font-semibold truncate ${AGENCY_COLOR[g.agencyCode] ?? "text-zinc-400"}`}>
                    {g.agencyCode}
                  </span>
                  <span className={`font-mono text-[11px] font-semibold ${scoreColor(g.alignmentScore)}`}>
                    {g.alignmentScore !== null ? `${g.alignmentScore}%` : "—"}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {g.closeDate}
                  </span>
                  <DraftProposalButton
                    grant={{
                      grant_id:         g.id,
                      grant_number:     g.opportunityNumber,
                      grant_title:      g.opportunityTitle,
                      grant_agency:     g.agencyCode,
                      grant_close_date: g.closeDate,
                    }}
                  />
                </div>
              )
            })}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-zinc-800 bg-zinc-950">
            <span className="font-mono text-[11px] text-zinc-500">
              Viewing {start.toLocaleString()}–{end.toLocaleString()} of {totalCount.toLocaleString()} total
            </span>
            <div className="flex items-center gap-2">
              {hasPrev
                ? <Link href={`?page=${page - 1}`} className={activeNav}>← Prev</Link>
                : <span className={disabledNav}>← Prev</span>
              }
              <span className="font-mono text-[10px] text-zinc-600 px-1">pg {page}</span>
              {hasNext
                ? <Link href={`?page=${page + 1}`} className={activeNav}>Next →</Link>
                : <span className={disabledNav}>Next →</span>
              }
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
