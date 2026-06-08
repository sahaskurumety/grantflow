"use client"

import { useState, useEffect, useRef, useTransition } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, X } from "lucide-react"
import { deleteResearcherDNA } from "./actions"

const CONFIRM_WORD = "DELETE"

export default function ResetDna({ userEmail }: { userEmail: string }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()

  const [open,        setOpen]        = useState(false)
  const [confirmText, setConfirmText] = useState("")
  const [error,       setError]       = useState<string | null>(null)

  const isConfirmed = confirmText === CONFIRM_WORD || confirmText === userEmail

  useEffect(() => {
    if (!open) return
    setTimeout(() => inputRef.current?.focus(), 50)
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) closeModal()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, isPending])

  function openModal() {
    setConfirmText("")
    setError(null)
    setOpen(true)
  }

  function closeModal() {
    if (isPending) return
    setOpen(false)
    setConfirmText("")
    setError(null)
  }

  function handleReset() {
    if (!isConfirmed || isPending) return
    startTransition(async () => {
      const res = await deleteResearcherDNA()
      if (res.error) { setError(res.error); return }
      setOpen(false)
      router.refresh()
    })
  }

  return (
    <>
      <button
        onClick={openModal}
        className="shrink-0 px-4 py-2 border border-red-800 text-red-400 text-[11px] uppercase tracking-[0.15em] hover:bg-red-950/40 transition-colors"
      >
        Reset Researcher DNA
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dna-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={closeModal}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-md bg-zinc-950 border border-red-900 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-red-900/60">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <h2
                  id="reset-dna-title"
                  className="text-sm font-semibold text-foreground"
                >
                  Reset Researcher DNA
                </h2>
              </div>
              <button
                onClick={closeModal}
                disabled={isPending}
                className="text-zinc-600 hover:text-zinc-300 transition-colors disabled:opacity-40"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-5 space-y-5">
              <div className="border border-red-900/50 bg-red-950/20 px-4 py-3 space-y-2">
                <p className="text-xs text-zinc-200 leading-5">
                  This action is permanent. It will delete:
                </p>
                <ul className="space-y-1 text-[11px] text-zinc-400 leading-5">
                  <li>• All capability chunks in the Researcher DNA index</li>
                  <li>• All publication embeddings (ORCID + Scholar)</li>
                  <li>• Your synthesized Research Persona</li>
                  <li>• Your synced ORCID connection</li>
                </ul>
                <p className="text-[11px] text-red-400 pt-1">
                  Grant alignment scores will be cleared. This cannot be undone.
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="reset-dna-input"
                  className="block text-[11px] uppercase tracking-[0.1em] text-zinc-500"
                >
                  Type{" "}
                  <span className="font-mono text-red-400">{CONFIRM_WORD}</span>
                  {" "}or your email address to confirm
                </label>
                <input
                  ref={inputRef}
                  id="reset-dna-input"
                  type="text"
                  value={confirmText}
                  onChange={e => setConfirmText(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && isConfirmed && handleReset()}
                  placeholder={CONFIRM_WORD}
                  disabled={isPending}
                  autoComplete="off"
                  className="w-full bg-background border border-zinc-700 px-3 py-2 text-sm font-mono text-foreground placeholder:text-zinc-700 focus:outline-none focus:border-red-700 focus:ring-1 focus:ring-red-900 disabled:opacity-50 transition-colors"
                />
              </div>

              {error && (
                <p className="text-[11px] font-mono text-red-400">{error}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  onClick={closeModal}
                  disabled={isPending}
                  className="px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReset}
                  disabled={!isConfirmed || isPending}
                  className="px-5 py-2 bg-red-900 text-red-100 text-[11px] uppercase tracking-[0.15em] hover:bg-red-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  {isPending ? "Resetting…" : "Confirm Reset"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
