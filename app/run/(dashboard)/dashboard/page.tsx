import Link from "next/link"
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react"
import { fetchGrantsFeed } from "@/services/grants/feed"
import { createClient } from "@/lib/supabase/server"
import { scoreGrantsForResearcher } from "@/services/rag/scoring"
import GrantFeedSection from "./grant-feed-section"
import type { GrantOpportunity } from "@/services/grants/feed"
import type { ScoredGrant } from "@/services/rag/scoring"

export const dynamic = "force-dynamic"

// ── Data fetching ─────────────────────────────────────────────────────────────

async function getGrants(page: number): Promise<{
  grants: GrantOpportunity[] | null
  totalCount: number
  error?: string
}> {
  try {
    const { grants, totalCount } = await fetchGrantsFeed(page)
    return { grants, totalCount }
  } catch (err) {
    const error = err instanceof Error ? err.message : "Unknown error"
    return { grants: null, totalCount: 0, error }
  }
}

interface DnaState {
  status: "ok" | "empty" | "waiting"
  value: string
  detail: string
  action?: { label: string; href: string }
  researcherId?: string
}

async function getResearcherDna(): Promise<DnaState> {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { status: "waiting", value: "Unavailable", detail: "Not authenticated" }

    const { data: researcher } = await supabase
      .from("researchers")
      .select("id, orcid_id")
      .eq("user_id", user.id)
      .maybeSingle()

    if (!researcher) {
      return {
        status: "empty",
        value: "Not synced",
        detail: "Sync your ORCID to unlock alignment scoring",
        action: { label: "Sync ORCID →", href: "/profile" },
      }
    }

    const { count: pubCount } = await supabase
      .from("publications")
      .select("*", { count: "exact", head: true })
      .eq("researcher_id", researcher.id)

    if (pubCount && pubCount > 0) {
      return {
        status: "ok",
        value: `Synced · ${pubCount} paper${pubCount === 1 ? "" : "s"}`,
        detail: researcher.orcid_id ? `ORCID ${researcher.orcid_id}` : "Publications indexed",
        researcherId: researcher.id,
      }
    }

    return {
      status: "empty",
      value: "Not synced",
      detail: "Sync your ORCID to unlock alignment scoring",
      action: { label: "Sync ORCID →", href: "/profile" },
    }
  } catch {
    return { status: "waiting", value: "Unavailable", detail: "Could not load researcher data" }
  }
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const params = await searchParams
  const page   = Math.max(1, parseInt(params.page ?? "1", 10) || 1)

  const [{ grants, totalCount, error }, dna] = await Promise.all([
    getGrants(page),
    getResearcherDna(),
  ])

  let scoredGrants: ScoredGrant[] | null = null
  if (dna.researcherId) {
    try {
      const result = await scoreGrantsForResearcher(dna.researcherId, 1)
      scoredGrants = result.grants
    } catch {
      // non-critical — alignment card degrades gracefully
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold text-foreground">Grant Readiness</h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            US Federal funding landscape · updated hourly
          </p>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground border border-border px-2 py-1">
          FY 2026
        </span>
      </div>

      {/* ── Status cards ── */}
      <div className="grid grid-cols-3 gap-3">
        <StatusCard
          label="Research DNA Index"
          status={dna.status}
          value={dna.value}
          detail={dna.detail}
          action={dna.action}
        />
        <StatusCard
          label="Active US Federal FOAs"
          status="ok"
          value={totalCount > 0 ? `${totalCount.toLocaleString()} live` : grants ? `${grants.length} live` : "Unavailable"}
          detail="Across NSF · NIH · DARPA · DOE · AFOSR"
        />
        <StatusCard
          label="Strategy Alignment"
          {...(dna.status === "ok" && scoredGrants
            ? {
                status: "ok",
                value:  topAgency(scoredGrants),
                detail: "Best-matched agency by publication embeddings",
              }
            : dna.status === "ok"
            ? {
                status: "waiting",
                value:  "Computing…",
                detail: "Based on your publication embeddings",
              }
            : {
                status: "waiting",
                value:  "Waiting for data",
                detail: "Requires Research DNA Index to be populated",
              }
          )}
        />
      </div>

      {/* ── Primary CTA ── */}
      <div className="border border-zinc-700 bg-zinc-900 p-6 flex flex-col items-center gap-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
          Primary Action
        </p>
        {dna.status === "ok" ? (
          <>
            <h2 className="text-sm font-semibold text-foreground text-center">
              Find Matching Grants for Your Research
            </h2>
            <p className="text-xs text-muted-foreground text-center max-w-sm">
              Your research profile is indexed. Browse the federal grant feed ranked
              by alignment score with your publication history.
            </p>
            <Link
              href="/grants"
              className="mt-1 px-8 py-2.5 bg-accent text-white text-[11px] uppercase tracking-[0.18em] hover:bg-[#1a5f8f] transition-colors"
            >
              View Matched Grants →
            </Link>
          </>
        ) : (
          <>
            <h2 className="text-sm font-semibold text-foreground text-center">
              Generate NIH Biosketch from ORCID
            </h2>
            <p className="text-xs text-muted-foreground text-center max-w-sm">
              Pull your publications, grants, and contributions directly from your
              ORCID record and compile an NIH-compliant biosketch in seconds.
            </p>
            <Link
              href="/profile"
              className="mt-1 px-8 py-2.5 bg-accent text-white text-[11px] uppercase tracking-[0.18em] hover:bg-[#1a5f8f] transition-colors"
            >
              Connect ORCID to Begin
            </Link>
          </>
        )}
      </div>

      {/* ── Live grant feed ── */}
      <GrantFeedSection grants={grants} totalCount={totalCount} page={page} error={error} />
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function topAgency(scored: ScoredGrant[]): string {
  const withScores = scored.filter(g => g.alignmentScore !== null)
  if (withScores.length === 0) return "No scores yet"
  // Average score per agency, then pick the best
  const byAgency: Record<string, number[]> = {}
  for (const g of withScores) {
    ;(byAgency[g.agencyCode] ??= []).push(g.alignmentScore!)
  }
  const [agency, scores] = Object.entries(byAgency)
    .sort((a, b) => {
      const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length
      return avg(b[1]) - avg(a[1])
    })[0]
  const avg = Math.round(scores.reduce((s, x) => s + x, 0) / scores.length)
  return `${agency} · ${avg}% avg match`
}

// ── StatusCard ────────────────────────────────────────────────────────────────

function StatusCard({
  label,
  status,
  value,
  detail,
  action,
}: {
  label: string
  status: "ok" | "empty" | "waiting"
  value: string
  detail: string
  action?: { label: string; href: string }
}) {
  const icon =
    status === "ok"    ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> :
    status === "empty" ? <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" /> :
                         <Clock className="w-3.5 h-3.5 text-zinc-500" />

  const valueColor =
    status === "ok"    ? "text-foreground" :
    status === "empty" ? "text-yellow-400" :
                         "text-zinc-500"

  return (
    <div className="border border-zinc-800 bg-zinc-950 p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.12em] text-zinc-500 font-semibold">
          {label}
        </span>
        {icon}
      </div>
      <p className={`text-sm font-semibold ${valueColor}`}>{value}</p>
      <p className="text-[11px] text-zinc-600 leading-4">{detail}</p>
      {action && (
        <Link
          href={action.href}
          className="text-[11px] text-accent hover:underline mt-auto pt-1"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}
