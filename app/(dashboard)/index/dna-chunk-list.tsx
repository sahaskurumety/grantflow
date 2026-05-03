"use client"

import { useState, useTransition } from "react"
import { Eye, EyeOff } from "lucide-react"
import { toggleChunkActive } from "./actions"

export interface ChunkRow {
  id: string
  capability_chunk: string
  source_title: string | null
  rfp_id: string | null
  is_active: boolean
  created_at: string
}

interface Props {
  chunks: ChunkRow[]
}

export default function DnaChunkList({ chunks: initialChunks }: Props) {
  const [chunks, setChunks] = useState(initialChunks)
  const [, startTransition] = useTransition()

  const active   = chunks.filter(c => c.is_active)
  const inactive = chunks.filter(c => !c.is_active)
  const sorted   = [...active, ...inactive]

  const totalCount  = chunks.length
  const activeCount = active.length

  if (initialChunks.length === 0) {
    return (
      <section className="border border-border">
        <SectionHeader totalCount={0} activeCount={0} />
        <div className="py-14 text-center space-y-2">
          <span className="font-mono text-[11px] text-zinc-600 uppercase tracking-[0.15em]">
            No capability chunks indexed
          </span>
          <p className="text-xs text-zinc-500">
            Sync your ORCID on the Profile page to build your Researcher DNA.
          </p>
        </div>
      </section>
    )
  }

  function handleToggle(id: string, current: boolean) {
    // Instant high-priority local update — no revert when the transition ends.
    setChunks(prev =>
      prev.map(c => (c.id === id ? { ...c, is_active: !current } : c)),
    )

    startTransition(async () => {
      const res = await toggleChunkActive(id, !current)
      if (res.error) {
        // Server rejected the change — roll back the local state.
        setChunks(prev =>
          prev.map(c => (c.id === id ? { ...c, is_active: current } : c)),
        )
      }
    })
  }

  return (
    <section className="border border-border">
      <SectionHeader totalCount={totalCount} activeCount={activeCount} />

      {/* Column headers */}
      <div className="px-4 py-1.5 border-b border-border bg-zinc-950 grid grid-cols-[28px_1fr_100px] gap-3">
        <span />
        <span className="text-[10px] uppercase tracking-[0.1em] text-zinc-700 font-semibold">
          Capability Chunk
        </span>
        <span className="text-[10px] uppercase tracking-[0.1em] text-zinc-700 font-semibold text-right">
          Status
        </span>
      </div>

      <div>
        {sorted.map((chunk, i) => {
          const isActive = chunk.is_active
          return (
            <div
              key={chunk.id}
              className={[
                "grid grid-cols-[28px_1fr_100px] px-4 py-3 border-b border-border last:border-b-0 gap-3 items-start",
                i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]",
                !isActive ? "opacity-50" : "",
              ].join(" ")}
            >
              {/* Toggle */}
              <button
                onClick={() => handleToggle(chunk.id, isActive)}
                title={isActive ? "De-index this chunk" : "Re-activate this chunk"}
                className={`mt-0.5 w-5 h-5 flex items-center justify-center transition-colors ${
                  isActive
                    ? "text-emerald-500 hover:text-emerald-300"
                    : "text-zinc-600 hover:text-zinc-400"
                }`}
              >
                {isActive
                  ? <Eye className="w-3.5 h-3.5" />
                  : <EyeOff className="w-3.5 h-3.5" />}
              </button>

              {/* Chunk text + source */}
              <div className="min-w-0">
                <p className="text-xs text-zinc-200 leading-relaxed">
                  {chunk.capability_chunk}
                </p>
                {chunk.source_title && (
                  <p className="text-[11px] text-zinc-600 mt-1 truncate" title={chunk.source_title}>
                    ↳ {chunk.source_title}
                  </p>
                )}
              </div>

              {/* Status badge */}
              <div className="flex justify-end mt-0.5">
                {isActive ? (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 border bg-emerald-950/30 text-emerald-400 border-emerald-800/40 whitespace-nowrap">
                    ● active
                  </span>
                ) : (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 border bg-orange-950/20 text-orange-400 border-orange-800/30 whitespace-nowrap">
                    ○ de-indexed
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function SectionHeader({
  totalCount,
  activeCount,
}: {
  totalCount: number
  activeCount: number
}) {
  return (
    <div className="px-4 py-3 border-b border-border bg-muted flex items-center justify-between">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        Capability Chunks
      </h2>
      {totalCount > 0 && (
        <span className="font-mono text-[10px] text-zinc-500">
          <span className="text-foreground font-semibold">{activeCount}</span>
          <span className="text-zinc-600"> / {totalCount} active</span>
        </span>
      )}
    </div>
  )
}
