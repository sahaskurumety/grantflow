"use client"

import { useState, useEffect, useRef } from "react"
import { History, Sparkles, Pencil, Hand } from "lucide-react"
import type { ProposalRevision } from "@/lib/types/database"

interface Props {
  revisions:      ProposalRevision[]
  onLoadRevision: (content: string) => void
}

export default function HistoryDropdown({ revisions, onLoadRevision }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("mousedown", onClick)
    window.addEventListener("keydown",   onKey)
    return () => {
      window.removeEventListener("mousedown", onClick)
      window.removeEventListener("keydown",   onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-3 py-2 border border-zinc-700 text-zinc-400 text-[11px] uppercase tracking-[0.15em] hover:border-zinc-500 transition-colors"
      >
        <History className="w-3 h-3" />
        History
        <span className="font-mono text-[10px] text-zinc-600 ml-1">({revisions.length})</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 z-30 w-96 max-h-96 overflow-y-auto bg-zinc-950 border border-zinc-700 shadow-2xl">
          <div className="px-3 py-2 border-b border-zinc-800 bg-zinc-900/50 sticky top-0">
            <span className="text-[10px] uppercase tracking-[0.15em] text-zinc-500 font-semibold">
              Revision History
            </span>
          </div>
          {revisions.length === 0 ? (
            <div className="px-3 py-6 text-center">
              <span className="text-[11px] text-zinc-600">No revisions yet</span>
            </div>
          ) : (
            revisions.map((rev, i) => (
              <button
                key={rev.id}
                onClick={() => { onLoadRevision(rev.content); setOpen(false) }}
                className="w-full text-left px-3 py-2.5 border-b border-zinc-800 last:border-b-0 hover:bg-zinc-900 transition-colors group"
              >
                <div className="flex items-center gap-2 mb-1">
                  <KindBadge kind={rev.kind} />
                  <span className="font-mono text-[10px] text-zinc-500">
                    {formatRelative(rev.created_at)}
                  </span>
                  {i === 0 && (
                    <span className="font-mono text-[9px] text-emerald-500 uppercase tracking-[0.1em] ml-auto">
                      current
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-300 line-clamp-2 leading-snug">
                  {rev.instruction
                    ? rev.instruction
                    : rev.kind === "generation"
                      ? "Initial AI generation"
                      : "Manual save"}
                </p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

function KindBadge({ kind }: { kind: ProposalRevision["kind"] }) {
  const map = {
    generation: { Icon: Sparkles, cls: "bg-accent/15 text-accent border-accent/30",       label: "gen" },
    refinement: { Icon: Pencil,   cls: "bg-purple-900/20 text-purple-400 border-purple-800/30", label: "refine" },
    manual:     { Icon: Hand,     cls: "bg-zinc-900 text-zinc-400 border-zinc-700",       label: "manual" },
  } as const
  const { Icon, cls, label } = map[kind]
  return (
    <span className={`inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] px-1.5 py-0.5 border ${cls}`}>
      <Icon className="w-2.5 h-2.5" />
      {label}
    </span>
  )
}

function formatRelative(iso: string): string {
  const diff  = Date.now() - new Date(iso).getTime()
  const mins  = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  if (mins < 1)   return "just now"
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}
