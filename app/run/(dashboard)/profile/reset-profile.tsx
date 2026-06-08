"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, X } from "lucide-react"

const CONFIRM_WORD = "DELETE"

export default function ResetProfile({ userEmail }: { userEmail: string }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  const [open,        setOpen]        = useState(false)
  const [confirmText, setConfirmText] = useState("")
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState<string | null>(null)

  const isConfirmed = confirmText === CONFIRM_WORD || confirmText === userEmail

  // Focus input when modal opens; close on Escape
  useEffect(() => {
    if (!open) return
    setTimeout(() => inputRef.current?.focus(), 50)
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !loading) closeModal()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, loading])

  function openModal() {
    setConfirmText("")
    setError(null)
    setOpen(true)
  }

  function closeModal() {
    if (loading) return
    setOpen(false)
    setConfirmText("")
    setError(null)
  }

  async function handleReset() {
    if (!isConfirmed || loading) return
    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/profile/reset", { method: "DELETE" })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) {
        setError(data.error ?? "Reset failed — try again")
        setLoading(false)
        return
      }
      setOpen(false)
      router.refresh()
    } catch {
      setError("Connection error — could not reach server")
      setLoading(false)
    }
  }

  return (
    <>
      {/* Trigger */}
      <button
        onClick={openModal}
        className="shrink-0 px-4 py-2 border border-red-800 text-red-400 text-[11px] uppercase tracking-[0.15em] hover:bg-red-950/40 transition-colors"
      >
        Reset Research Profile
      </button>

      {/* Modal overlay */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={closeModal}
            aria-hidden="true"
          />

          {/* Panel */}
          <div className="relative z-10 w-full max-w-md bg-zinc-950 border border-red-900 shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-red-900/60">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <h2
                  id="reset-modal-title"
                  className="text-sm font-semibold text-foreground"
                >
                  Reset Research Profile
                </h2>
              </div>
              <button
                onClick={closeModal}
                disabled={loading}
                className="text-zinc-600 hover:text-zinc-300 transition-colors disabled:opacity-40"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 py-5 space-y-5">
              {/* Warning callout */}
              <div className="border border-red-900/50 bg-red-950/20 px-4 py-3 space-y-2">
                <p className="text-xs text-zinc-200 leading-5">
                  This action is permanent. It will delete:
                </p>
                <ul className="space-y-1 text-[11px] text-zinc-400 leading-5">
                  <li>• All 1024-dimension publication embeddings (ORCID + Scholar)</li>
                  <li>• Your Research DNA persona summary</li>
                  <li>• Your synced ORCID connection</li>
                  <li>• All Grant Index capability chunks</li>
                </ul>
                <p className="text-[11px] text-red-400 pt-1">
                  Grant alignment scores will also be cleared. This cannot be undone.
                </p>
              </div>

              {/* Confirmation input */}
              <div className="space-y-2">
                <label
                  htmlFor="reset-confirm-input"
                  className="block text-[11px] uppercase tracking-[0.1em] text-zinc-500"
                >
                  Type{" "}
                  <span className="font-mono text-red-400">{CONFIRM_WORD}</span>
                  {" "}or your email address to confirm
                </label>
                <input
                  ref={inputRef}
                  id="reset-confirm-input"
                  type="text"
                  value={confirmText}
                  onChange={e => setConfirmText(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && isConfirmed && handleReset()}
                  placeholder={CONFIRM_WORD}
                  disabled={loading}
                  autoComplete="off"
                  className="w-full bg-background border border-zinc-700 px-3 py-2 text-sm font-mono text-foreground placeholder:text-zinc-700 focus:outline-none focus:border-red-700 focus:ring-1 focus:ring-red-900 disabled:opacity-50 transition-colors"
                />
              </div>

              {/* Error message */}
              {error && (
                <p className="text-[11px] font-mono text-red-400">{error}</p>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  onClick={closeModal}
                  disabled={loading}
                  className="px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReset}
                  disabled={!isConfirmed || loading}
                  className="px-5 py-2 bg-red-900 text-red-100 text-[11px] uppercase tracking-[0.15em] hover:bg-red-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? "Resetting…" : "Confirm Reset"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
