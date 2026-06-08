"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Upload, FileText } from "lucide-react"

interface UploadEvent {
  type: "log" | "progress" | "done" | "error" | "persona"
  message: string
  pct?: number
}

export default function BibUpload() {
  const router = useRouter()
  const inputRef  = useRef<HTMLInputElement>(null)
  const logRef    = useRef<HTMLDivElement>(null)
  const abortRef  = useRef<AbortController | null>(null)

  const [logs,     setLogs]     = useState<string[]>([])
  const [progress, setProgress] = useState(0)
  const [running,  setRunning]  = useState(false)
  const [done,     setDone]     = useState(false)
  const [persona,  setPersona]  = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)

  const appendLog = useCallback((msg: string) => {
    setLogs(prev => {
      const next = [...prev, msg]
      setTimeout(() => {
        if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
      }, 0)
      return next
    })
  }, [])

  async function processFile(file: File) {
    if (!file.name.endsWith(".bib")) {
      appendLog("ERROR: Only .bib files are supported")
      return
    }

    setLogs([])
    setProgress(0)
    setDone(false)
    setPersona(null)
    setRunning(true)
    setFileName(file.name)

    const ac = new AbortController()
    abortRef.current = ac

    const formData = new FormData()
    formData.append("file", file)

    let response: Response
    try {
      response = await fetch("/api/profile/upload-bib", {
        method: "POST",
        body: formData,
        signal: ac.signal,
      })
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        appendLog("Import stopped — no data was saved")
      } else {
        appendLog("Connection error — could not reach server")
      }
      setRunning(false)
      return
    }

    if (!response.ok || !response.body) {
      const text = await response.text().catch(() => "unknown error")
      appendLog(`Error ${response.status}: ${text}`)
      setRunning(false)
      return
    }

    const reader  = response.body.getReader()
    const decoder = new TextDecoder()
    let   buffer  = ""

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
            const event = JSON.parse(raw) as UploadEvent
            if (event.type === "log")   appendLog(event.message)
            if (event.type === "error") { appendLog(`ERROR: ${event.message}`); setRunning(false) }
            if (event.type === "progress" && event.pct !== undefined) setProgress(event.pct)
            if (event.type === "persona") setPersona(event.message)
            if (event.type === "done") {
              setDone(true)
              setRunning(false)
              router.refresh()
            }
          } catch {
            // skip malformed lines
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        appendLog("Import stopped — no data was saved")
      }
    }

    setRunning(false)
  }

  function stopUpload() {
    abortRef.current?.abort()
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) processFile(file)
    e.target.value = ""
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) processFile(file)
  }

  return (
    <section className="border border-border">
      <div className="px-4 py-3 border-b border-border bg-muted flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Google Scholar Import
        </h2>
        {done && (
          <span className="text-[10px] text-accent uppercase tracking-[0.1em]">Imported</span>
        )}
      </div>

      <div className="p-4 space-y-4">
        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => !running && inputRef.current?.click()}
          className={[
            "border-2 border-dashed rounded-none px-6 py-8 flex flex-col items-center gap-2.5",
            "transition-colors cursor-pointer select-none",
            running
              ? "border-zinc-700 opacity-50 cursor-not-allowed"
              : dragOver
              ? "border-accent bg-accent/5"
              : "border-zinc-700 hover:border-zinc-500",
          ].join(" ")}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".bib"
            className="hidden"
            onChange={onFileChange}
            disabled={running}
          />
          {running ? (
            <Upload className="w-5 h-5 text-zinc-500 animate-bounce" />
          ) : (
            <FileText className="w-5 h-5 text-zinc-500" />
          )}
          <div className="text-center">
            <p className="text-xs text-zinc-300">
              {running
                ? `Processing ${fileName ?? "file"}…`
                : fileName && done
                ? fileName
                : "Import from Google Scholar (.bib)"}
            </p>
            {!running && (
              <p className="text-[11px] text-zinc-600 mt-1">
                Drop a .bib file here or click to browse
              </p>
            )}
          </div>
        </div>

        {/* Stop button */}
        {running && (
          <button
            onClick={stopUpload}
            className="w-full py-1.5 border border-red-700 text-red-400 text-[11px] uppercase tracking-[0.15em] hover:bg-red-950/40 transition-colors"
          >
            Stop Import
          </button>
        )}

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
            className="bg-[#06060a] border border-zinc-800 font-mono text-[12px] p-3 h-36 overflow-y-auto leading-5"
          >
            {logs.map((l, i) => (
              <div key={i}>
                <span className="text-zinc-600 select-none mr-2">$</span>
                <span className={l.startsWith("ERROR") ? "text-red-400" : "text-zinc-300"}>{l}</span>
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

        {/* Updated persona callout */}
        {persona && (
          <div className="border border-accent/30 bg-accent/5 px-4 py-3">
            <p className="text-[10px] uppercase tracking-[0.12em] text-accent mb-1.5">
              Updated Research DNA
            </p>
            <p className="text-sm text-foreground leading-relaxed">{persona}</p>
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">
          Export your library from Google Scholar → My library → Select all → Export → BibTeX.
          Re-uploading replaces the previous Scholar import. ORCID papers are unaffected.
        </p>
      </div>
    </section>
  )
}
