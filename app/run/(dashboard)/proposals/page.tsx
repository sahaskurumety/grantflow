import Link from "next/link"
import { redirect } from "next/navigation"
import { FileEdit, ChevronRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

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

const STATUS_COLOR: Record<string, string> = {
  draft:     "bg-zinc-900 text-zinc-300 border-zinc-700",
  in_review: "bg-blue-950/30 text-blue-400 border-blue-800/40",
  submitted: "bg-emerald-950/30 text-emerald-400 border-emerald-800/40",
  archived:  "bg-zinc-950 text-zinc-600 border-zinc-800",
}

export default async function ProposalsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()
  if (!researcher) redirect("/profile")

  const { data: proposals } = await supabase
    .from("proposals")
    .select("id, grant_id, grant_number, grant_title, grant_agency, grant_close_date, status, updated_at")
    .eq("researcher_id", researcher.id)
    .order("updated_at", { ascending: false })

  const items = proposals ?? []

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold text-foreground">Proposals</h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Active drafts you&apos;ve started against discovered grants
          </p>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground border border-border px-2 py-1">
          {items.length} {items.length === 1 ? "draft" : "drafts"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="border border-zinc-800 flex flex-col items-center gap-3 py-16 text-center">
          <FileEdit className="w-5 h-5 text-zinc-600" />
          <span className="font-mono text-[11px] text-zinc-600 uppercase tracking-[0.15em]">
            No drafts yet
          </span>
          <p className="text-xs text-zinc-500 max-w-xs">
            Click &ldquo;Draft&rdquo; on any grant in Grant Discovery to start a proposal.
          </p>
          <Link
            href="/grants"
            className="mt-1 text-[11px] text-accent hover:underline uppercase tracking-[0.12em]"
          >
            Go to Grant Discovery →
          </Link>
        </div>
      ) : (
        <div className="border border-zinc-800">
          {/* Section header */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 bg-zinc-950">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Active Drafts
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              sorted by last edited
            </span>
          </div>

          {/* Column headers */}
          <div className="grid grid-cols-[140px_1fr_80px_90px_110px_24px] gap-2 px-4 py-1.5 border-b border-zinc-800 bg-zinc-950">
            {(["Grant ID", "Title", "Agency", "Status", "Updated", ""] as const).map((h, i) => (
              <span key={i} className="text-[10px] uppercase tracking-[0.1em] text-zinc-600 font-semibold">
                {h}
              </span>
            ))}
          </div>

          {/* Rows */}
          {items.map((p, i) => (
            <Link
              key={p.id}
              href={`/proposals/drafts/${p.grant_id}`}
              className={[
                "grid grid-cols-[140px_1fr_80px_90px_110px_24px] gap-2 px-4 py-2.5 items-center",
                "border-b border-zinc-800 last:border-b-0 group hover:bg-zinc-900/50 transition-colors",
                i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]",
              ].join(" ")}
            >
              <span className="font-mono text-[11px] text-accent truncate pr-2">
                {p.grant_number ?? "—"}
              </span>
              <span className="text-xs text-foreground truncate pr-4">
                {p.grant_title}
              </span>
              <span className={`font-mono text-[11px] font-semibold truncate ${AGENCY_COLOR[p.grant_agency ?? ""] ?? "text-zinc-400"}`}>
                {p.grant_agency ?? "—"}
              </span>
              <span className={`font-mono text-[10px] px-1.5 py-0.5 border w-fit ${STATUS_COLOR[p.status]}`}>
                {p.status}
              </span>
              <span className="font-mono text-[11px] text-zinc-500">
                {formatRelative(p.updated_at)}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-700 group-hover:text-zinc-400 transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function formatRelative(iso: string): string {
  const diff  = Date.now() - new Date(iso).getTime()
  const mins  = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days  = Math.floor(diff / 86_400_000)
  if (mins < 1)   return "just now"
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}
