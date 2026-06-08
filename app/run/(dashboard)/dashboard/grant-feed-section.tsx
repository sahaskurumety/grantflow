"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { RefreshCw, ExternalLink, AlertCircle } from "lucide-react"
import type { GrantOpportunity } from "@/services/grants/feed"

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

// ── Component ─────────────────────────────────────────────────────────────────

interface Props {
  grants: GrantOpportunity[] | null
  totalCount: number
  page: number
  error?: string
}

export default function GrantFeedSection({ grants, totalCount, page, error }: Props) {
  const router = useRouter()

  // Empty / error state
  if (!grants || grants.length === 0) {
    return (
      <div className="border border-zinc-800">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 bg-zinc-950">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            US Federal Grant Feed
          </span>
        </div>
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <AlertCircle className="w-5 h-5 text-zinc-600" />
          <p className="text-xs text-muted-foreground max-w-xs">
            {error
              ? `Could not load live feed: ${error}`
              : "No opportunities returned. The grants.gov API may be temporarily unavailable."}
          </p>
          <button
            onClick={() => router.refresh()}
            className="flex items-center gap-2 px-4 py-1.5 border border-zinc-700 text-[11px] uppercase tracking-[0.12em] text-zinc-400 hover:border-accent hover:text-accent transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      </div>
    )
  }

  const start   = (page - 1) * PAGE_SIZE + 1
  const end     = Math.min(page * PAGE_SIZE, totalCount)
  const hasPrev = page > 1
  const hasNext = end < totalCount

  const navBtn = "flex items-center px-3 py-1 border text-[11px] uppercase tracking-[0.12em] font-mono transition-colors"
  const activeNav = `${navBtn} border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200`
  const disabledNav = `${navBtn} border-zinc-800 text-zinc-700 cursor-not-allowed`

  return (
    <div className="border border-zinc-800">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 bg-zinc-950">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          US Federal Grant Feed
        </span>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] text-muted-foreground">
            Viewing {start.toLocaleString()}–{end.toLocaleString()} of {totalCount.toLocaleString()} live opportunities
          </span>
          <button
            onClick={() => router.refresh()}
            title="Refresh feed"
            className="text-zinc-600 hover:text-zinc-400 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-[160px_1fr_90px_110px_110px] gap-0 px-4 py-1.5 border-b border-zinc-800 bg-zinc-950">
        {(["Grant ID", "Title", "Agency", "Open Date", "Close Date"] as const).map(h => (
          <span key={h} className="text-[10px] uppercase tracking-[0.1em] text-zinc-600 font-semibold">
            {h}
          </span>
        ))}
      </div>

      {/* Rows */}
      <div>
        {grants.map((g, i) => {
          const rowClasses = [
            "grid grid-cols-[160px_1fr_90px_110px_110px] px-4 py-2.5 items-center",
            "border-b border-zinc-800 last:border-b-0",
            "hover:bg-zinc-900 transition-colors group",
            i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]",
          ].join(" ")

          const detailUrl = g.opportunityId
            ? `https://www.grants.gov/search-results-detail/${g.opportunityId}`
            : undefined

          return (
            <a
              key={g.id}
              href={detailUrl}
              target={detailUrl ? "_blank" : undefined}
              rel={detailUrl ? "noopener noreferrer" : undefined}
              className={rowClasses}
            >
              <span className="font-mono text-[11px] text-accent truncate pr-2">
                {g.opportunityNumber}
              </span>
              <div className="flex items-center gap-2 min-w-0 pr-4">
                <span className="text-xs text-foreground truncate">{g.opportunityTitle}</span>
                {detailUrl && (
                  <ExternalLink className="w-3 h-3 text-zinc-600 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
              </div>
              <span className={`font-mono text-[11px] font-semibold truncate ${AGENCY_COLOR[g.agencyCode] ?? "text-zinc-400"}`}>
                {g.agencyCode}
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                {g.openDate}
              </span>
              <span className="font-mono text-[11px] text-zinc-400">
                {g.closeDate}
              </span>
            </a>
          )
        })}
      </div>

      {/* Pagination footer */}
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
  )
}
