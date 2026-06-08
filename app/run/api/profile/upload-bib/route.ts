import { type NextRequest } from "next/server"
import { createClient, createServiceClient } from "@/lib/supabase/server"
import { embedBatch } from "@/services/ai/embeddings"
import { generateResearchPersona } from "@/services/ai/claude"
import { parseBibTeX } from "@/lib/bibtex"

interface UploadEvent {
  type: "log" | "progress" | "done" | "error" | "persona"
  message: string
  pct?: number
}

const enc = new TextEncoder()
const line = (e: UploadEvent) => enc.encode(JSON.stringify(e) + "\n")

const EMBED_BATCH = 50
const DB_BATCH    = 100

export async function POST(request: NextRequest): Promise<Response> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 })

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()
  if (!researcher) return Response.json({ error: "Researcher profile not found" }, { status: 404 })

  let bibText: string
  try {
    const formData = await request.formData()
    const file = formData.get("file")
    if (!(file instanceof File)) throw new Error("No file provided")
    if (!file.name.endsWith(".bib")) throw new Error("File must be a .bib file")
    bibText = await file.text()
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to read file"
    return Response.json({ error: msg }, { status: 400 })
  }

  const { signal } = request

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: UploadEvent) => {
        try { controller.enqueue(line(e)) } catch { /* client gone */ }
      }

      try {
        // ── Step 1: Parse BibTeX (0 → 10%) ─────────────────────────────────
        emit({ type: "log",      message: "Parsing BibTeX file…" })
        const entries = parseBibTeX(bibText)

        if (entries.length === 0) {
          emit({ type: "error", message: "No valid entries found in .bib file." })
          controller.close()
          return
        }

        emit({ type: "log",      message: `Found ${entries.length} entries` })
        emit({ type: "progress", pct: 10, message: "" })

        // ── Step 2: Embed titles + abstracts (10 → 75%) ─────────────────────
        const embedBatches = Math.ceil(entries.length / EMBED_BATCH)
        const allEmbeddings: number[][] = []

        for (let i = 0; i < embedBatches; i++) {
          const batch = entries.slice(i * EMBED_BATCH, (i + 1) * EMBED_BATCH)
          const texts = batch.map(e =>
            [e.title, e.abstract, e.venue, e.year?.toString()].filter(Boolean).join(" · ")
          )
          emit({
            type: "log",
            message: `Embedding entries (${Math.min((i + 1) * EMBED_BATCH, entries.length)}/${entries.length})…`,
          })
          emit({ type: "progress", pct: 10 + Math.round(65 * ((i + 1) / embedBatches)), message: "" })

          try {
            const vecs = await embedBatch(texts)
            allEmbeddings.push(...vecs)
          } catch (err) {
            const reason = err instanceof Error ? err.message : String(err)
            emit({ type: "log", message: `  Embedding batch ${i + 1} failed: ${reason}` })
            allEmbeddings.push(...new Array(batch.length).fill(null))
          }
        }

        // ── Abort gate ─────────────────────────────────────────────────────
        if (signal.aborted) {
          controller.close()
          return
        }

        // ── Step 3: Replace manual pubs + insert (75 → 85%) ─────────────────
        emit({ type: "log",      message: "Replacing Scholar import in database…" })
        emit({ type: "progress", pct: 75, message: "" })

        // Use service role to delete existing manual entries
        const svcSupabase = createServiceClient()
        await svcSupabase
          .from("publications")
          .delete()
          .eq("researcher_id", researcher.id)
          .eq("origin", "manual")

        const rows = entries
          .map((e, i) => ({
            researcher_id: researcher.id,
            title:    e.title,
            abstract: e.abstract,
            year:     e.year,
            venue:    e.venue,
            doi:      e.doi,
            origin:   "manual" as const,
            embedding: allEmbeddings[i] ? JSON.stringify(allEmbeddings[i]) : null,
          }))
          .filter(r => r.embedding !== null)

        let insertedCount = 0
        for (let i = 0; i < rows.length; i += DB_BATCH) {
          const { error } = await supabase
            .from("publications")
            .insert(rows.slice(i, i + DB_BATCH))
          if (error) {
            emit({ type: "log", message: `  Insert batch ${Math.floor(i / DB_BATCH) + 1} failed: ${error.message}` })
          } else {
            insertedCount += Math.min(DB_BATCH, rows.length - i)
          }
        }

        emit({ type: "log",      message: `Inserted ${insertedCount} publications` })
        emit({ type: "progress", pct: 85, message: "" })

        // ── Step 4: Unified persona from ALL pubs (85 → 95%) ────────────────
        emit({ type: "log", message: "Regenerating unified Research DNA persona…" })
        const { data: allPubs } = await supabase
          .from("publications")
          .select("title, year, venue, origin")
          .eq("researcher_id", researcher.id)

        if (allPubs && allPubs.length > 0) {
          try {
            const persona = await generateResearchPersona(allPubs)
            emit({ type: "persona",  message: persona })
            emit({ type: "log",      message: `Persona: ${persona}` })

            await supabase
              .from("researchers")
              .update({ research_persona: persona })
              .eq("id", researcher.id)
          } catch (err) {
            const reason = err instanceof Error ? err.message : String(err)
            emit({ type: "log", message: `  Persona generation failed: ${reason}` })
          }
        }

        emit({ type: "progress", pct: 95, message: "" })
        emit({
          type: "done",
          message: `Import complete — ${insertedCount} Scholar papers added · research persona updated.`,
        })
      } catch (err) {
        if (!signal.aborted) {
          const message = err instanceof Error ? err.message : "Unknown error"
          emit({ type: "error", message: `Import failed: ${message}` })
        }
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type":           "application/x-ndjson; charset=utf-8",
      "Transfer-Encoding":      "chunked",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
