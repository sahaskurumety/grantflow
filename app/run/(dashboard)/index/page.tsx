import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import PersonaEditor from "./persona-editor"
import DnaChunkList, { type ChunkRow } from "./dna-chunk-list"
import ResetDna from "./reset-dna"

export const dynamic = "force-dynamic"

// ── Page shell — synchronous, renders instantly ───────────────────────────────

export default function ResearcherDnaPage() {
  return (
    <div className="p-6 space-y-5 max-w-[67rem]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-semibold text-foreground">Researcher DNA</h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Curate the capability chunks the AI uses for grant matching and drafting
          </p>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground border border-border px-2 py-1">
          pgvector · 1024-dim
        </span>
      </div>

      <Suspense fallback={<DnaSkeleton />}>
        <DnaContent />
      </Suspense>
    </div>
  )
}

// ── Async data layer — streams in behind the skeleton ─────────────────────────

async function DnaContent() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id, research_persona")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!researcher) redirect("/login")

  const { data: rawChunks } = await supabase
    .from("grant_index")
    .select("id, capability_chunk, source_title, rfp_id, is_active, created_at")
    .eq("researcher_id", researcher.id)
    .order("created_at", { ascending: false })

  const chunks: ChunkRow[] = rawChunks ?? []

  return (
    <>
      <PersonaEditor initialPersona={researcher.research_persona ?? null} />

      <DnaChunkList chunks={chunks} />

      {/* ── Danger Zone ── */}
      <section className="border border-red-900/50">
        <div className="px-4 py-3 border-b border-red-900/50 bg-red-950/10">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-red-500">
            Danger Zone
          </h2>
        </div>
        <div className="p-4 flex items-center justify-between gap-6">
          <div className="min-w-0">
            <p className="text-sm text-foreground">Reset Researcher DNA</p>
            <p className="text-[11px] text-zinc-500 mt-0.5 leading-4">
              Permanently delete the Researcher DNA Profile including capability chunks,
              publication embeddings, synthesized persona, and your ORCID connection.
            </p>
          </div>
          <ResetDna userEmail={user.email ?? ""} />
        </div>
      </section>
    </>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function DnaSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      {/* Persona section */}
      <div className="border border-zinc-800">
        <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-950">
          <div className="h-2 w-32 bg-zinc-800" />
        </div>
        <div className="p-4 space-y-2">
          <div className="h-2.5 bg-zinc-800 w-full" />
          <div className="h-2.5 bg-zinc-800 w-4/5" />
        </div>
      </div>

      {/* Chunk list */}
      <div className="border border-zinc-800">
        <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-950">
          <div className="h-2 w-28 bg-zinc-800" />
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className={`grid grid-cols-[28px_1fr_100px] px-4 py-3 gap-3 border-b border-zinc-800 last:border-b-0 ${
              i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]"
            }`}
          >
            <div className="h-3.5 w-3.5 bg-zinc-800 rounded-full mt-0.5" />
            <div className="space-y-1.5">
              <div className="h-2.5 bg-zinc-800" style={{ width: `${60 + (i % 5) * 8}%` }} />
              <div className="h-2 w-40 bg-zinc-900" />
            </div>
            <div className="flex justify-end">
              <div className="h-4 w-14 bg-zinc-800" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
