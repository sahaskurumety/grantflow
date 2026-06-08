"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeft, ExternalLink, Pencil, Eye, CheckCircle2, RotateCcw, Sparkles } from "lucide-react"
import DraftWorkspace from "./draft-workspace"
import PreviewView from "./preview-view"
import { markAsReady, reopenDraft } from "./actions"
import type { MatchedChunk } from "@/services/rag/match-chunks"
import type { Proposal, ProposalRevision } from "@/lib/types/database"

type Status = Proposal["status"]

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

const STATUS_COLOR: Record<Status, string> = {
  draft:     "bg-zinc-900 text-zinc-300 border-zinc-700",
  in_review: "bg-blue-950/30 text-blue-300 border-blue-800/40",
  submitted: "bg-emerald-950/30 text-emerald-400 border-emerald-800/40",
  archived:  "bg-zinc-950 text-zinc-600 border-zinc-800",
}

interface Props {
  proposal:         Proposal
  detailUrl:        string
  matchedChunks:    MatchedChunk[]
  hasPersona:       boolean
  initialDraft:     string
  initialRevisions: ProposalRevision[]
}

export default function DraftLayout({
  proposal,
  detailUrl,
  matchedChunks,
  hasPersona,
  initialDraft,
  initialRevisions,
}: Props) {
  const router = useRouter()
  const [tab,        setTab]        = useState<"edit" | "preview">("edit")
  const [draft,      setDraft]      = useState(initialDraft)
  const [status,     setStatus]     = useState<Status>(proposal.status)
  const [revisions,  setRevisions]  = useState<ProposalRevision[]>(initialRevisions)
  const [statusErr,  setStatusErr]  = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function addRevision(rev: ProposalRevision) {
    setRevisions(prev => [rev, ...prev])
  }

  function handleMarkReady() {
    setStatusErr(null)
    startTransition(async () => {
      const res = await markAsReady(proposal.id)
      if (res.error) { setStatusErr(res.error); return }
      setStatus("in_review")
      router.refresh()
    })
  }

  function handleReopen() {
    setStatusErr(null)
    startTransition(async () => {
      const res = await reopenDraft(proposal.id)
      if (res.error) { setStatusErr(res.error); return }
      setStatus("draft")
      router.refresh()
    })
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ── Top bar ───────────────────────────────────────────────────────────── */}
      <header className="shrink-0 border-b border-border bg-zinc-950/50">
        <div className="px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/proposals"
              className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-zinc-300 uppercase tracking-[0.12em] transition-colors shrink-0"
            >
              <ChevronLeft className="w-3 h-3" />
              All Proposals
            </Link>
            <div className="h-4 w-px bg-zinc-800" />
            <h1 className="text-sm font-semibold text-foreground truncate">
              {proposal.grant_title}
            </h1>
            <span className={`font-mono text-[10px] font-semibold shrink-0 ${AGENCY_COLOR[proposal.grant_agency ?? ""] ?? "text-zinc-400"}`}>
              {proposal.grant_agency ?? "—"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className={`font-mono text-[10px] px-2 py-1 border uppercase tracking-[0.1em] ${STATUS_COLOR[status]}`}>
              {status.replace("_", " ")}
            </span>

            {status === "draft" ? (
              <button
                onClick={handleMarkReady}
                disabled={isPending || !draft.trim()}
                title={!draft.trim() ? "Generate or write a draft first" : ""}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 text-white text-[10px] uppercase tracking-[0.15em] hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <CheckCircle2 className="w-3 h-3" />
                Mark as Ready
              </button>
            ) : status === "in_review" ? (
              <button
                onClick={handleReopen}
                disabled={isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-700 text-zinc-400 text-[10px] uppercase tracking-[0.15em] hover:border-zinc-500 disabled:opacity-40 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reopen Draft
              </button>
            ) : null}
          </div>
        </div>

        {/* Tab bar */}
        <div className="px-6 flex items-center gap-1 border-t border-zinc-900">
          <TabButton active={tab === "edit"}    onClick={() => setTab("edit")}    icon={Pencil} label="Edit" />
          <TabButton active={tab === "preview"} onClick={() => setTab("preview")} icon={Eye}    label="Preview" />
        </div>

        {statusErr && (
          <div className="px-6 pb-2">
            <p className="text-[11px] font-mono text-red-400">{statusErr}</p>
          </div>
        )}
      </header>

      {/* ── Tab content ───────────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {tab === "edit" ? (
          <div className="grid grid-cols-2 h-full overflow-hidden">
            {/* LEFT: grant details + DNA chunks */}
            <div className="border-r border-border overflow-y-auto">
              <div className="p-6 space-y-5">
                <div>
                  <a
                    href={detailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] text-accent hover:underline"
                  >
                    View full announcement on grants.gov
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Metadata */}
                <section className="border border-border">
                  <div className="px-4 py-2.5 border-b border-border bg-muted">
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      RFP Requirements
                    </h2>
                  </div>
                  <div className="p-4 space-y-2.5">
                    <DetailRow
                      label="Number"
                      value={<span className="font-mono text-accent">{proposal.grant_number ?? "—"}</span>}
                    />
                    <DetailRow
                      label="Close Date"
                      value={<span className="font-mono text-foreground">{proposal.grant_close_date ?? "—"}</span>}
                    />
                    <p className="text-[11px] text-zinc-600 pt-2 leading-relaxed">
                      Full requirements live on grants.gov — open the announcement above for
                      solicitation details, eligibility, and page limits.
                    </p>
                  </div>
                </section>

                {/* Active DNA chunks */}
                <section className="border border-border">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted">
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Active DNA Chunks Matched
                    </h2>
                    <span className="font-mono text-[10px] text-zinc-500">
                      top {matchedChunks.length}
                    </span>
                  </div>

                  {matchedChunks.length === 0 ? (
                    <div className="p-4">
                      <p className="text-[11px] text-zinc-500 leading-relaxed">
                        No active DNA chunks yet. Visit{" "}
                        <Link href="/index" className="text-accent hover:underline">
                          Researcher DNA
                        </Link>
                        {" "}to activate capability chunks for grant matching.
                      </p>
                    </div>
                  ) : (
                    <div>
                      {matchedChunks.map((chunk, i) => (
                        <div
                          key={chunk.id}
                          className={[
                            "px-4 py-2.5 border-b border-border last:border-b-0 flex items-start gap-3",
                            i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]",
                          ].join(" ")}
                        >
                          <span className="font-mono text-emerald-500 text-[11px] mt-0.5 select-none">●</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-zinc-200 leading-relaxed">
                              {chunk.capability_chunk}
                            </p>
                            <p className="font-mono text-[10px] text-zinc-600 mt-1">
                              cosine similarity · {(chunk.score * 100).toFixed(1)}%
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>

            {/* RIGHT: workspace */}
            <div className="overflow-y-auto bg-[#08080b]">
              <div className="p-6 h-full flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-accent" />
                    <h2 className="text-sm font-semibold text-foreground">AI Workspace</h2>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-600 border border-zinc-800 px-2 py-1">
                    claude-sonnet-4-6
                  </span>
                </div>

                <DraftWorkspace
                  proposalId={proposal.id}
                  grantId={proposal.grant_id}
                  draft={draft}
                  onDraftChange={setDraft}
                  hasPersona={hasPersona}
                  hasChunks={matchedChunks.length > 0}
                  revisions={revisions}
                  onRevisionAdded={addRevision}
                />
              </div>
            </div>
          </div>
        ) : (
          <PreviewView
            grantId={proposal.grant_id}
            grantTitle={proposal.grant_title}
            agency={proposal.grant_agency}
            closeDate={proposal.grant_close_date}
            draft={draft}
          />
        )}
      </div>
    </div>
  )
}

function TabButton({
  active, onClick, icon: Icon, label,
}: {
  active:  boolean
  onClick: () => void
  icon:    typeof Pencil
  label:   string
}) {
  return (
    <button
      onClick={onClick}
      className={[
        "flex items-center gap-1.5 px-4 py-2 text-[11px] uppercase tracking-[0.12em] font-mono transition-colors",
        "border-b-2 -mb-px",
        active
          ? "border-accent text-foreground"
          : "border-transparent text-zinc-500 hover:text-zinc-300",
      ].join(" ")}
    >
      <Icon className="w-3 h-3" />
      {label}
    </button>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_1fr] items-baseline gap-3">
      <span className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
        {label}
      </span>
      <span className="text-xs">{value}</span>
    </div>
  )
}
