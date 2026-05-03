"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { Search } from "lucide-react"

export interface ChunkRow {
  id: string
  capability_chunk: string
  rfp_id: string | null
  created_at: string
}

interface Props {
  chunks: ChunkRow[]
  lastSynced: string | null
}

export default function ChunkBrowser({ chunks, lastSynced }: Props) {
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return chunks
    return chunks.filter(c => c.capability_chunk.toLowerCase().includes(q))
  }, [chunks, query])

  const pubChunks = filtered.filter(c => c.rfp_id === null)
  const rfpChunks = filtered.filter(c => c.rfp_id !== null)

  // ── Empty state ──────────────────────────────────────────────────────────────
  if (chunks.length === 0) {
    return (
      <div className="border border-zinc-800 flex flex-col items-center gap-3 py-16 text-center">
        <span className="font-mono text-[11px] text-zinc-600 uppercase tracking-[0.15em]">
          No chunks indexed
        </span>
        <p className="text-xs text-zinc-500 max-w-xs">
          Sync your ORCID or upload a BibTeX file to build your Grant Index.
        </p>
        <Link
          href="/profile"
          className="mt-1 text-[11px] text-accent hover:underline uppercase tracking-[0.12em]"
        >
          Go to Profile →
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* ── Stats bar ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-zinc-400">
            <span className="text-foreground font-semibold">{chunks.length}</span> capability chunks indexed
          </span>
          {query && (
            <span className="font-mono text-[10px] text-zinc-600">
              · {filtered.length} matching
            </span>
          )}
        </div>
        {lastSynced && (
          <span className="font-mono text-[10px] text-zinc-600">
            Last synced {formatRelative(lastSynced)}
          </span>
        )}
      </div>

      {/* ── Search input ── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="filter chunks…"
          className="w-full bg-background border border-zinc-800 pl-8 pr-3 py-2 font-mono text-[12px] text-foreground placeholder:text-zinc-700 focus:outline-none focus:border-zinc-600 transition-colors"
        />
      </div>

      {/* ── No results after filter ── */}
      {filtered.length === 0 && (
        <div className="border border-zinc-800 py-8 text-center">
          <span className="font-mono text-[11px] text-zinc-600">
            No chunks match &ldquo;{query}&rdquo;
          </span>
        </div>
      )}

      {/* ── Publication-derived chunks (rfp_id = null) ── */}
      {pubChunks.length > 0 && (
        <ChunkTable
          label="From Publications"
          badge="pub"
          rows={pubChunks}
          globalOffset={0}
          allChunks={filtered}
        />
      )}

      {/* ── RFP-linked chunks ── */}
      {rfpChunks.length > 0 && (
        <ChunkTable
          label="From RFP Analysis"
          badge="rfp"
          rows={rfpChunks}
          globalOffset={pubChunks.length}
          allChunks={filtered}
        />
      )}
    </div>
  )
}

// ── ChunkTable ────────────────────────────────────────────────────────────────

function ChunkTable({
  label,
  badge,
  rows,
  globalOffset,
}: {
  label: string
  badge: "pub" | "rfp"
  rows: ChunkRow[]
  globalOffset: number
  allChunks: ChunkRow[]
}) {
  const badgeClass =
    badge === "pub"
      ? "bg-accent/10 text-accent border-accent/20"
      : "bg-purple-900/20 text-purple-400 border-purple-800/30"

  return (
    <div className="border border-zinc-800">
      {/* Section header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-950">
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
          {label}
        </span>
        <span className={`font-mono text-[10px] px-2 py-0.5 border ${badgeClass}`}>
          {rows.length}
        </span>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-[48px_1fr] px-4 py-1.5 border-b border-zinc-800 bg-zinc-950">
        <span className="text-[10px] uppercase tracking-[0.1em] text-zinc-700 font-semibold">#</span>
        <span className="text-[10px] uppercase tracking-[0.1em] text-zinc-700 font-semibold">Capability</span>
      </div>

      {/* Rows */}
      {rows.map((row, i) => (
        <div
          key={row.id}
          className={[
            "grid grid-cols-[48px_1fr] px-4 py-2.5 border-b border-zinc-800 last:border-b-0",
            i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]",
          ].join(" ")}
        >
          <span className="font-mono text-[11px] text-zinc-700 select-none pt-px">
            {String(globalOffset + i + 1).padStart(3, "0")}
          </span>
          <span className="text-xs text-zinc-300 leading-relaxed">
            {row.capability_chunk}
          </span>
        </div>
      ))}
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins  = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days  = Math.floor(diff / 86_400_000)
  if (mins < 1)   return "just now"
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}
