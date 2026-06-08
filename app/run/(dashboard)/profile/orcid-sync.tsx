"use client"

import { useState, useRef, useLayoutEffect } from "react"
import { useRouter } from "next/navigation"
import type { Researcher } from "@/lib/types/database"

function formatOrcid(raw: string): string {
  const digits = raw.replace(/[^0-9Xx]/gi, "").toUpperCase().slice(0, 16)
  return [digits.slice(0, 4), digits.slice(4, 8), digits.slice(8, 12), digits.slice(12, 16)]
    .filter(Boolean)
    .join("-")
}

interface SyncEvent {
  type: "log" | "progress" | "done" | "error" | "persona"
  message: string
  pct?: number
}

export default function OrcidSync({ researcher }: { researcher: Researcher }) {
  const router = useRouter()
  const [orcidId, setOrcidId]   = useState(() => formatOrcid(researcher.orcid_id ?? ""))
  const [logs, setLogs]         = useState<string[]>([])
  const [progress, setProgress] = useState(0)
  const [running, setRunning]   = useState(false)
  const [done, setDone]         = useState(false)
  const [persona, setPersona]   = useState<string | null>(null)
  const logRef     = useRef<HTMLDivElement>(null)
  const inputRef   = useRef<HTMLInputElement>(null)
  const nextCursor = useRef<number | null>(null)
  const abortRef   = useRef<AbortController | null>(null)

  useLayoutEffect(() => {
    if (nextCursor.current !== null && inputRef.current) {
      inputRef.current.setSelectionRange(nextCursor.current, nextCursor.current)
      nextCursor.current = null
    }
  })

  function handleOrcidChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    const rawCursor = e.target.selectionStart ?? raw.length
    const digits = raw.replace(/[^0-9Xx]/gi, "").toUpperCase().slice(0, 16)
    const formatted = [digits.slice(0, 4), digits.slice(4, 8), digits.slice(8, 12), digits.slice(12, 16)]
      .filter(Boolean)
      .join("-")
    const digitsBeforeCursor = Math.min(
      raw.slice(0, rawCursor).replace(/[^0-9Xx]/gi, "").length,
      digits.length,
    )
    const dashesBefore =
      (digitsBeforeCursor > 4  && digits.length > 4  ? 1 : 0) +
      (digitsBeforeCursor > 8  && digits.length > 8  ? 1 : 0) +
      (digitsBeforeCursor > 12 && digits.length > 12 ? 1 : 0)
    nextCursor.current = digitsBeforeCursor + dashesBefore
    setOrcidId(formatted)
  }

  function stopSync() {
    abortRef.current?.abort()
  }

  async function startSync() {
    setLogs([])
    setProgress(0)
    setDone(false)
    setPersona(null)
    setRunning(true)

    const ac = new AbortController()
    abortRef.current = ac

    let response: Response
    try {
      response = await fetch("/api/profile/orcid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orcid_id: orcidId }),
        signal: ac.signal,
      })
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setLogs(prev => [...prev, "Sync stopped — no data was saved"])
      } else {
        setLogs(["Connection error — could not reach server"])
      }
      setRunning(false)
      return
    }

    if (!response.ok || !response.body) {
      const text = await response.text().catch(() => "unknown error")
      setLogs([`Error ${response.status}: ${text}`])
      setRunning(false)
      return
    }

    const reader  = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer    = ""

    try {
      while (true) {
        const { done: streamDone, value } = await reader.read()
        if (streamDone) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() ?? ""

        for (const raw of lines) {
          if (!raw.trim()) continue
          try {
            const event = JSON.parse(raw) as SyncEvent
            if (event.type === "log") {
              setLogs(prev => {
                const next = [...prev, event.message]
                setTimeout(() => {
                  if (logRef.current)
                    logRef.current.scrollTop = logRef.current.scrollHeight
                }, 0)
                return next
              })
            }
            if (event.type === "progress" && event.pct !== undefined) {
              setProgress(event.pct)
            }
            if (event.type === "persona") {
              setPersona(event.message)
            }
            if (event.type === "done") {
              setDone(true)
              setRunning(false)
              router.refresh()
            }
            if (event.type === "error") {
              setLogs(prev => {
                const next = [...prev, `ERROR: ${event.message}`]
                setTimeout(() => {
                  if (logRef.current)
                    logRef.current.scrollTop = logRef.current.scrollHeight
                }, 0)
                return next
              })
              setRunning(false)
            }
          } catch {
            // skip malformed lines
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setLogs(prev => [...prev, "Sync stopped — no data was saved"])
      }
    }

    setRunning(false)
  }

  const isValidOrcid = /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(orcidId)

  return (
    <section className="border border-border">
      <div className="px-4 py-3 border-b border-border bg-muted flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Synchronize Research History
        </h2>
        {done && (
          <span className="text-[10px] text-accent uppercase tracking-[0.1em]">Synced</span>
        )}
      </div>

      <div className="p-4 space-y-4">
        {/* ORCID input + button */}
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label
              htmlFor="orcid-input"
              className="block text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5"
            >
              ORCID iD
            </label>
            <input
              ref={inputRef}
              id="orcid-input"
              value={orcidId}
              onChange={handleOrcidChange}
              placeholder="0000-0000-0000-0000"
              inputMode="numeric"
              disabled={running}
              className="w-full bg-background border border-border px-3 py-2 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent disabled:opacity-50"
            />
          </div>
          {running ? (
            <button
              onClick={stopSync}
              className="px-5 py-2 border border-red-700 text-red-400 text-[11px] uppercase tracking-[0.15em] hover:bg-red-950/40 transition-colors shrink-0"
            >
              Stop
            </button>
          ) : (
            <button
              onClick={startSync}
              disabled={!isValidOrcid}
              className="px-5 py-2 bg-accent text-white text-[11px] uppercase tracking-[0.15em] hover:bg-[#1a5f8f] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              Sync
            </button>
          )}
        </div>

        {/* Progress bar */}
        {(running || done) && (
          <div className="h-0.5 bg-border overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Terminal log */}
        {logs.length > 0 && (
          <div
            ref={logRef}
            className="bg-[#06060a] border border-zinc-800 font-mono text-[12px] p-3 h-44 overflow-y-auto leading-5"
          >
            {logs.map((line, i) => (
              <div key={i}>
                <span className="text-zinc-600 select-none mr-2">$</span>
                <span className="text-zinc-300">{line}</span>
              </div>
            ))}
            {running && (
              <div>
                <span className="text-zinc-600 select-none mr-2">$</span>
                <span className="text-accent animate-pulse">▌</span>
              </div>
            )}
          </div>
        )}

        {/* Persona callout — shown immediately on the persona event */}
        {persona && (
          <div className="border border-accent/30 bg-accent/5 px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.12em] text-accent mb-1.5">
              Research Persona
            </p>
            <p className="text-sm text-foreground leading-relaxed">{persona}</p>
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">
          Fetches publications from the ORCID public API, generates Voyage-3-large embeddings,
          and stores them in your grant index for RAG-assisted drafting.
        </p>
      </div>
    </section>
  )
}
