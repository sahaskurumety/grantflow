import { type NextRequest } from "next/server"
import { z } from "zod"
import { createClient, createServiceClient } from "@/lib/supabase/server"
import { embedBatch } from "@/services/ai/embeddings"
import { generateResearchPersona, extractCapabilityChunks } from "@/services/ai/claude"

const RequestSchema = z.object({
  orcid_id: z
    .string()
    .regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/, "Invalid ORCID format"),
  institution:          z.string().optional(),
  research_directorate: z.string().optional(),
})

// ORCID public API v3.0 response types
interface OrcidWorks {
  group?: OrcidGroup[]
}
interface OrcidGroup {
  "work-summary": OrcidWorkSummary[]
}
interface OrcidWorkSummary {
  title: { title: { value: string } } | null
  "publication-date": { year: { value: string } } | null
  "journal-title": { value: string } | null
  "external-ids": {
    "external-id": Array<{
      "external-id-type": string
      "external-id-value": string
    }>
  } | null
}

interface SyncEvent {
  type: "log" | "progress" | "done" | "error" | "persona"
  message: string
  pct?: number
}

const enc = new TextEncoder()
function line(event: SyncEvent): Uint8Array {
  return enc.encode(JSON.stringify(event) + "\n")
}

const PUB_EMBED_BATCH  = 50   // publications per Voyage batch
const CAP_CLAUDE_BATCH = 20   // publications per Claude capability-extraction call
const DB_INSERT_BATCH  = 100  // rows per Supabase insert

export async function POST(request: NextRequest): Promise<Response> {
  const json = await request.json().catch(() => null) as unknown
  const parsed = RequestSchema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: "Invalid ORCID ID" }, { status: 400 })
  }
  const { orcid_id, institution, research_directorate } = parsed.data

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .single()

  if (!researcher) {
    return Response.json({ error: "Researcher profile not found" }, { status: 404 })
  }

  const { signal } = request

  const stream = new ReadableStream({
    async start(controller) {
      // Wrap enqueue so it silently drops events after client disconnects.
      const emit = (event: SyncEvent) => {
        try { controller.enqueue(line(event)) } catch { /* client gone */ }
      }

      try {
        // ── Step 1: Fetch ORCID (0 → 5%) ──────────────────────────────────────
        emit({ type: "log", message: "Fetching ORCID metadata…" })

        const orcidRes = await fetch(
          `https://pub.orcid.org/v3.0/${orcid_id}/works`,
          { headers: { Accept: "application/json" } }
        )

        if (!orcidRes.ok) {
          emit({
            type: "error",
            message: `ORCID API returned ${orcidRes.status}: ${orcidRes.statusText}`,
          })
          controller.close()
          return
        }

        const orcidData = (await orcidRes.json()) as OrcidWorks
        const groups    = orcidData.group ?? []
        const summaries = groups.map(g => g["work-summary"][0]).filter(Boolean)

        emit({ type: "log",      message: `Found ${summaries.length} publications` })
        emit({ type: "progress", pct: 5, message: "" })

        const pubs = summaries.map(s => ({
          title: s.title?.title?.value ?? "Untitled",
          year:  s["publication-date"]?.year?.value
            ? parseInt(s["publication-date"].year.value, 10)
            : null,
          venue: s["journal-title"]?.value ?? null,
          doi:   s["external-ids"]?.["external-id"]?.find(
                   e => e["external-id-type"] === "doi"
                 )?.["external-id-value"] ?? null,
        }))

        // ── Step 2: Embed publications (5 → 50%) ───────────────────────────────
        const embedBatches   = Math.ceil(pubs.length / PUB_EMBED_BATCH)
        const allEmbeddings: number[][] = []

        for (let i = 0; i < embedBatches; i++) {
          const batch = pubs.slice(i * PUB_EMBED_BATCH, (i + 1) * PUB_EMBED_BATCH)
          const texts = batch.map(p =>
            [p.title, p.venue, p.year?.toString()].filter(Boolean).join(" · ")
          )
          emit({
            type: "log",
            message: `Embedding publications (batch ${i + 1}/${embedBatches})…`,
          })
          emit({ type: "progress", pct: 5 + Math.round(45 * ((i + 1) / embedBatches)), message: "" })

          const embeddings = await embedBatch(texts)
          allEmbeddings.push(...embeddings)
        }

        // ── Abort gate ─────────────────────────────────────────────────────────
        // Check before ANY database write. Steps 1-2 are pure computation so
        // aborting there leaves the profile untouched — which is exactly what
        // the user expects when they hit Stop.
        if (signal.aborted) {
          controller.close()
          return
        }

        // ── Step 3: Write publications (50 → 55%) ──────────────────────────────
        emit({ type: "log",      message: "Writing publications to database…" })
        emit({ type: "progress", pct: 50, message: "" })

        // Use service role to delete orcid entries — RLS restricts
        // client-level deletes to manual entries only.
        const serviceSupabase = createServiceClient()
        const { error: deleteError } = await serviceSupabase
          .from("publications")
          .delete()
          .eq("researcher_id", researcher.id)
          .eq("origin", "orcid")

        if (deleteError) {
          emit({ type: "error", message: `DB delete error: ${deleteError.message}` })
          controller.close()
          return
        }

        const pubRows = pubs.map((p, i) => ({
          researcher_id: researcher.id,
          title:    p.title,
          abstract: null as string | null,
          year:     p.year,
          venue:    p.venue,
          doi:      p.doi,
          origin:   "orcid" as const,
          embedding: JSON.stringify(allEmbeddings[i]),
        }))

        for (let i = 0; i < pubRows.length; i += DB_INSERT_BATCH) {
          const { error } = await supabase
            .from("publications")
            .insert(pubRows.slice(i, i + DB_INSERT_BATCH))

          if (error) {
            emit({ type: "error", message: `DB insert error: ${error.message}` })
            controller.close()
            return
          }
        }

        emit({ type: "progress", pct: 55, message: "" })

        // ── Step 4: Unified Research Persona (55 → 60%) ───────────────────────
        // Query ALL publications (orcid + manual) for a combined persona.
        emit({ type: "log", message: "Generating unified Research DNA persona…" })
        const { data: allPubs } = await supabase
          .from("publications")
          .select("title, year, venue, origin")
          .eq("researcher_id", researcher.id)
        const persona = await generateResearchPersona(allPubs ?? pubs.map(p => ({ ...p, origin: "orcid" as const })))
        emit({ type: "log",      message: `Persona: ${persona}` })
        emit({ type: "persona",  message: persona })
        emit({ type: "progress", pct: 60, message: "" })

        // ── Step 5: Extract capability chunks (60 → 85%) ───────────────────────
        emit({ type: "log", message: `Building Grant Index from ${pubs.length} publications…` })

        await supabase
          .from("grant_index")
          .delete()
          .eq("researcher_id", researcher.id)

        const capBatches = Math.ceil(pubs.length / CAP_CLAUDE_BATCH)
        const allChunks: Array<{ text: string; sourceTitle: string }> = []

        for (let i = 0; i < capBatches; i++) {
          const batchStart = i * CAP_CLAUDE_BATCH
          const batchEnd   = Math.min(batchStart + CAP_CLAUDE_BATCH, pubs.length)
          const batch      = pubs.slice(batchStart, batchEnd)

          emit({
            type: "log",
            message: `Extracting capability chunks (${batchEnd}/${pubs.length})…`,
          })
          emit({
            type: "progress",
            pct: 60 + Math.round(25 * ((i + 1) / capBatches)),
            message: "",
          })

          try {
            const capArrays = await extractCapabilityChunks(batch)
            for (let j = 0; j < capArrays.length; j++) {
              const sourceTitle = batch[j]?.title ?? "Unknown"
              for (const cap of capArrays[j]) {
                if (cap.trim()) allChunks.push({ text: cap.trim(), sourceTitle })
              }
            }
            emit({ type: "log", message: `  → ${allChunks.length} chunks accumulated` })
          } catch (err) {
            const reason = err instanceof Error ? err.message : String(err)
            emit({ type: "log", message: `  Claude extraction failed (batch ${i + 1}): ${reason}` })
          }
        }

        emit({ type: "log", message: `Capability extraction complete: ${allChunks.length} total chunks` })

        // ── Step 6: Embed capability chunks (85 → 92%) ─────────────────────────
        emit({ type: "log",      message: `Embedding ${allChunks.length} capability chunks…` })
        emit({ type: "progress", pct: 85, message: "" })

        let chunkEmbeddings: number[][] = []
        if (allChunks.length > 0) {
          try {
            chunkEmbeddings = await embedBatch(allChunks.map(c => c.text))
            emit({ type: "log", message: `  → ${chunkEmbeddings.length} embeddings generated` })
          } catch (err) {
            const reason = err instanceof Error ? err.message : String(err)
            emit({ type: "log", message: `  Embedding failed: ${reason}` })
          }
        }

        // ── Step 7: Write grant_index (92 → 97%) ───────────────────────────────
        emit({ type: "log",      message: "Writing capability chunks to Grant Index…" })
        emit({ type: "progress", pct: 92, message: "" })

        let insertedCount = 0
        if (chunkEmbeddings.length === allChunks.length && allChunks.length > 0) {
          const indexRows = allChunks.map((chunk, i) => ({
            researcher_id:    researcher.id,
            rfp_id:           null as string | null,
            capability_chunk: chunk.text,
            source_title:     chunk.sourceTitle,
            embedding:        JSON.stringify(chunkEmbeddings[i]),
          }))

          for (let i = 0; i < indexRows.length; i += DB_INSERT_BATCH) {
            const slice = indexRows.slice(i, i + DB_INSERT_BATCH)
            try {
              const { error } = await supabase
                .from("grant_index")
                .insert(slice)

              if (error) {
                emit({ type: "log", message: `  Insert batch ${Math.floor(i / DB_INSERT_BATCH) + 1} failed: ${error.message}` })
                continue
              }
              insertedCount += slice.length
            } catch (err) {
              const reason = err instanceof Error ? err.message : String(err)
              emit({ type: "log", message: `  Insert batch ${Math.floor(i / DB_INSERT_BATCH) + 1} threw: ${reason}` })
              continue
            }
          }
        } else if (allChunks.length > 0) {
          emit({ type: "log", message: `  Skipping insert — embedding count mismatch (${chunkEmbeddings.length} vs ${allChunks.length})` })
        }

        emit({
          type: "log",
          message: `Grant Index: ${insertedCount}/${allChunks.length} capability chunks written.`,
        })
        emit({ type: "progress", pct: 97, message: "" })

        // ── Step 8: Persist profile fields (97 → 100%) ─────────────────────────
        await supabase
          .from("researchers")
          .update({
            orcid_id,
            research_persona: persona,
            ...(institution          !== undefined ? { institution }          : {}),
            ...(research_directorate !== undefined ? { research_directorate } : {}),
          })
          .eq("id", researcher.id)

        emit({ type: "progress", pct: 100, message: "" })
        emit({
          type: "done",
          message: `Sync complete — ${pubs.length} papers · ${insertedCount} capability chunks indexed.`,
        })
      } catch (err) {
        if (!signal.aborted) {
          const message = err instanceof Error ? err.message : "Unknown error"
          emit({ type: "error", message: `Sync failed: ${message}` })
        }
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Transfer-Encoding": "chunked",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
