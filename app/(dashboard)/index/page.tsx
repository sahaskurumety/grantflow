import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import ChunkBrowser, { type ChunkRow } from "./chunk-browser"

// ── Page shell — synchronous, renders instantly ───────────────────────────────

export default function GrantIndexPage() {
  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold text-foreground">Grant Index</h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Indexed capability chunks used to score and draft against RFPs
          </p>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground border border-border px-2 py-1">
          pgvector · 1024-dim
        </span>
      </div>

      <Suspense fallback={<ChunkSkeleton />}>
        <ChunkContent />
      </Suspense>
    </div>
  )
}

// ── Async data layer — streams in behind the skeleton ─────────────────────────

async function ChunkContent() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()

  let chunks: ChunkRow[] = []

  if (researcher) {
    const { data } = await supabase
      .from("grant_index")
      .select("id, capability_chunk, rfp_id, created_at")
      .eq("researcher_id", researcher.id)
      .order("created_at", { ascending: false })

    chunks = data ?? []
  }

  return <ChunkBrowser chunks={chunks} lastSynced={chunks[0]?.created_at ?? null} />
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function ChunkSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {/* Stats + search bar placeholders */}
      <div className="flex items-center justify-between">
        <div className="h-2.5 w-48 bg-zinc-800 rounded-none" />
        <div className="h-2.5 w-24 bg-zinc-800 rounded-none" />
      </div>
      <div className="h-9 bg-zinc-900 border border-zinc-800" />

      {/* Table rows */}
      <div className="border border-zinc-800">
        <div className="px-4 py-2 border-b border-zinc-800 bg-zinc-950">
          <div className="h-2 w-28 bg-zinc-800" />
        </div>
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className={`grid grid-cols-[48px_1fr] px-4 py-2.5 gap-4 border-b border-zinc-800 last:border-b-0 ${
              i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]"
            }`}
          >
            <div className="h-2.5 w-6 bg-zinc-800" />
            <div className="h-2.5 bg-zinc-800" style={{ width: `${55 + (i % 4) * 10}%` }} />
          </div>
        ))}
      </div>
    </div>
  )
}
