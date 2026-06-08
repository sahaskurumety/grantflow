"use client"

import { useState, useTransition } from "react"
import { RefreshCw, Pencil, Check, X } from "lucide-react"
import { savePersona, regeneratePersona } from "./actions"

interface Props {
  initialPersona: string | null
}

export default function PersonaEditor({ initialPersona }: Props) {
  const [persona,   setPersona]   = useState(initialPersona ?? "")
  const [editing,   setEditing]   = useState(false)
  const [draft,     setDraft]     = useState("")
  const [error,     setError]     = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function startEdit() {
    setDraft(persona)
    setEditing(true)
    setError(null)
  }

  function cancelEdit() {
    setEditing(false)
    setError(null)
  }

  function handleSave() {
    startTransition(async () => {
      const res = await savePersona(draft)
      if (res.error) { setError(res.error); return }
      setPersona(draft.trim())
      setEditing(false)
    })
  }

  function handleRegenerate() {
    setError(null)
    startTransition(async () => {
      const res = await regeneratePersona()
      if (res.error) { setError(res.error); return }
      if (res.persona) {
        setPersona(res.persona)
        setDraft(res.persona)
      }
      setEditing(false)
    })
  }

  return (
    <section className="border border-border">
      <div className="px-4 py-3 border-b border-border bg-muted flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Synthesized Persona
        </h2>
        <span className="text-[10px] text-zinc-600 font-mono">
          regenerates from active chunks
        </span>
      </div>

      <div className="p-4 space-y-3">
        {editing ? (
          <>
            <textarea
              value={draft}
              onChange={e => setDraft(e.target.value)}
              rows={3}
              disabled={isPending}
              className="w-full bg-background border border-border px-3 py-2 text-sm text-foreground font-mono resize-none focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                disabled={isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white text-[11px] uppercase tracking-[0.12em] hover:bg-[#1a5f8f] disabled:opacity-50 transition-colors"
              >
                <Check className="w-3 h-3" />
                Save
              </button>
              <button
                onClick={cancelEdit}
                disabled={isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-700 text-zinc-400 text-[11px] uppercase tracking-[0.12em] hover:border-zinc-500 disabled:opacity-50 transition-colors"
              >
                <X className="w-3 h-3" />
                Cancel
              </button>
              <button
                onClick={handleRegenerate}
                disabled={isPending}
                className="ml-auto flex items-center gap-1.5 px-3 py-1.5 border border-zinc-700 text-zinc-400 text-[11px] uppercase tracking-[0.12em] hover:border-zinc-500 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${isPending ? "animate-spin" : ""}`} />
                Regenerate from Active
              </button>
            </div>
          </>
        ) : (
          <>
            {persona ? (
              <p className="text-sm text-foreground leading-relaxed">{persona}</p>
            ) : (
              <p className="text-sm text-zinc-600 italic">
                No persona yet — sync ORCID on the Profile page, or click Regenerate from Active.
              </p>
            )}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={startEdit}
                disabled={isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-700 text-zinc-400 text-[11px] uppercase tracking-[0.12em] hover:border-zinc-500 disabled:opacity-50 transition-colors"
              >
                <Pencil className="w-3 h-3" />
                Edit
              </button>
              <button
                onClick={handleRegenerate}
                disabled={isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-zinc-700 text-zinc-400 text-[11px] uppercase tracking-[0.12em] hover:border-zinc-500 disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${isPending ? "animate-spin" : ""}`} />
                {isPending ? "Generating…" : "Regenerate from Active"}
              </button>
            </div>
          </>
        )}

        {error && (
          <p className="text-[11px] text-red-400 font-mono">{error}</p>
        )}
      </div>
    </section>
  )
}
