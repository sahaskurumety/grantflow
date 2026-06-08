"use client"

import { useState, useRef, useTransition } from "react"
import { Sparkles, Save, Square, AlertCircle, Wand2, X } from "lucide-react"
import { saveDraft, saveAndRecordRevision } from "./actions"
import HistoryDropdown from "./history-dropdown"
import type { ProposalRevision } from "@/lib/types/database"

interface Props {
  proposalId:   string
  grantId:      string
  draft:        string
  onDraftChange: (next: string) => void
  hasPersona:   boolean
  hasChunks:    boolean
  revisions:    ProposalRevision[]
  onRevisionAdded: (rev: ProposalRevision) => void
}

export default function DraftWorkspace({
  proposalId,
  grantId,
  draft,
  onDraftChange,
  hasPersona,
  hasChunks,
  revisions,
  onRevisionAdded,
}: Props) {
  const [streaming,      setStreaming]      = useState<"generate" | "refine" | null>(null)
  const [error,          setError]          = useState<string | null>(null)
  const [savedAt,        setSavedAt]        = useState<string | null>(null)
  const [refineOpen,     setRefineOpen]     = useState(false)
  const [refineInput,    setRefineInput]    = useState("")
  const [isPending, startTransition]        = useTransition()
  const abortRef = useRef<AbortController | null>(null)

  const canGenerate = hasPersona || hasChunks
  const isEmpty     = draft.length === 0

  async function streamFrom(url: string, kind: "generation" | "refinement", instruction: string | null) {
    setError(null)
    setStreaming(kind === "generation" ? "generate" : "refine")
    onDraftChange("")

    const ac = new AbortController()
    abortRef.current = ac

    try {
      const res = await fetch(url, {
        method:  "POST",
        signal:  ac.signal,
        headers: { "Content-Type": "application/json" },
        body:    instruction ? JSON.stringify({ instruction }) : undefined,
      })

      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "")
        throw new Error(text || `Request failed (${res.status})`)
      }

      const reader  = res.body.getReader()
      const decoder = new TextDecoder()
      let acc = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        acc += decoder.decode(value, { stream: true })
        onDraftChange(acc)
      }

      // Save + record revision
      startTransition(async () => {
        const result = await saveAndRecordRevision(proposalId, acc, kind, instruction)
        if (result.error) {
          setError(`Generated, but save failed: ${result.error}`)
          return
        }
        if (result.revision) onRevisionAdded(result.revision)
        setSavedAt(new Date().toISOString())
      })
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError(kind === "refinement" ? "Refinement stopped" : "Generation stopped")
      } else {
        const reason = err instanceof Error ? err.message : "Unknown error"
        setError(`${kind === "refinement" ? "Refinement" : "Generation"} failed: ${reason}`)
      }
    } finally {
      setStreaming(null)
    }
  }

  function handleGenerate() {
    streamFrom(`/api/proposals/draft/${grantId}`, "generation", null)
  }

  function handleRefineSubmit() {
    const trimmed = refineInput.trim()
    if (!trimmed) return
    setRefineOpen(false)
    setRefineInput("")
    streamFrom(`/api/proposals/draft/${grantId}/refine`, "refinement", trimmed)
  }

  function handleStop() {
    abortRef.current?.abort()
  }

  function handleManualSave() {
    setError(null)
    startTransition(async () => {
      const res = await saveDraft(proposalId, draft)
      if (res.error) { setError(res.error); return }
      setSavedAt(new Date().toISOString())
    })
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-3">
      {/* Action bar */}
      <div className="flex items-center gap-2 flex-wrap">
        {streaming ? (
          <button
            onClick={handleStop}
            className="flex items-center gap-1.5 px-4 py-2 border border-red-700 text-red-400 text-[11px] uppercase tracking-[0.15em] hover:bg-red-950/40 transition-colors"
          >
            <Square className="w-3 h-3 fill-current" />
            Stop
          </button>
        ) : (
          <>
            <button
              onClick={handleGenerate}
              disabled={!canGenerate || isPending}
              className="flex items-center gap-1.5 px-4 py-2 bg-accent text-white text-[11px] uppercase tracking-[0.15em] hover:bg-[#1a5f8f] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              {isEmpty ? "Generate First Draft" : "Regenerate Draft"}
            </button>

            <button
              onClick={() => setRefineOpen(o => !o)}
              disabled={isEmpty || isPending}
              className="flex items-center gap-1.5 px-3 py-2 border border-purple-700/50 text-purple-300 text-[11px] uppercase tracking-[0.15em] hover:bg-purple-950/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Wand2 className="w-3 h-3" />
              Refine with Feedback
            </button>
          </>
        )}

        <button
          onClick={handleManualSave}
          disabled={!!streaming || isPending || isEmpty}
          className="flex items-center gap-1.5 px-3 py-2 border border-zinc-700 text-zinc-400 text-[11px] uppercase tracking-[0.15em] hover:border-zinc-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Save className="w-3 h-3" />
          Save
        </button>

        <div className="ml-auto flex items-center gap-2">
          {savedAt && !streaming && (
            <span className="font-mono text-[10px] text-zinc-600">
              saved {formatRelative(savedAt)}
            </span>
          )}
          <HistoryDropdown revisions={revisions} onLoadRevision={onDraftChange} />
        </div>
      </div>

      {/* Refine input */}
      {refineOpen && (
        <div className="border border-purple-700/40 bg-purple-950/15 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase tracking-[0.12em] text-purple-300 font-semibold">
              Revision Instruction
            </label>
            <button
              onClick={() => { setRefineOpen(false); setRefineInput("") }}
              className="text-zinc-500 hover:text-zinc-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <textarea
            value={refineInput}
            onChange={e => setRefineInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleRefineSubmit()
            }}
            placeholder="e.g. make Specific Aim 2 more quantitative, add a power calculation…"
            rows={3}
            autoFocus
            className="w-full bg-background border border-purple-900/40 px-3 py-2 text-xs font-mono text-foreground placeholder:text-zinc-700 focus:outline-none focus:border-purple-500 resize-none"
          />
          <div className="flex items-center justify-between">
            <span className="font-mono text-[9px] text-zinc-600 uppercase tracking-[0.1em]">
              ⌘↵ to submit
            </span>
            <button
              onClick={handleRefineSubmit}
              disabled={!refineInput.trim()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-700 text-white text-[10px] uppercase tracking-[0.15em] hover:bg-purple-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Wand2 className="w-2.5 h-2.5" />
              Apply Revision
            </button>
          </div>
        </div>
      )}

      {/* Pre-generation hint */}
      {!canGenerate && !streaming && (
        <div className="border border-yellow-900/40 bg-yellow-950/15 px-4 py-3 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
          <p className="text-[11px] text-yellow-200/80 leading-relaxed">
            Sync ORCID and activate at least one DNA chunk before generating.
            The draft is grounded in your research persona and active capability chunks.
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="border border-red-900/50 bg-red-950/20 px-4 py-2.5 flex items-start gap-2.5">
          <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-[11px] font-mono text-red-300">{error}</p>
        </div>
      )}

      {/* Draft area */}
      <div className="flex-1 flex flex-col min-h-0 border border-zinc-800 bg-[#06060a]">
        {isEmpty && !streaming ? (
          <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
            <Sparkles className="w-6 h-6 text-zinc-700 mb-3" />
            <span className="font-mono text-[11px] text-zinc-600 uppercase tracking-[0.15em]">
              No draft yet
            </span>
            <p className="text-xs text-zinc-500 mt-2 max-w-xs">
              Click <span className="text-accent">Generate First Draft</span> to compose
              an initial proposal grounded in your Researcher DNA.
            </p>
          </div>
        ) : (
          <textarea
            value={draft}
            onChange={e => onDraftChange(e.target.value)}
            readOnly={!!streaming}
            placeholder="Generated draft will stream in here…"
            className="flex-1 w-full bg-transparent text-foreground text-sm font-mono p-4 leading-6 resize-none focus:outline-none"
          />
        )}

        {streaming && (
          <div className="px-4 py-1.5 border-t border-zinc-800 bg-zinc-950 flex items-center gap-2">
            <span className="text-accent animate-pulse font-mono text-xs">▌</span>
            <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-[0.12em]">
              {streaming === "refine" ? "refining" : "streaming"} · claude-sonnet-4-6
            </span>
          </div>
        )}
      </div>
    </div>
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
