"use client"

import { useState } from "react"
import { Download, FileText } from "lucide-react"
import { MarkdownRender } from "./markdown-render"

interface Props {
  grantId:    string
  grantTitle: string
  agency:     string | null
  closeDate:  string | null
  draft:      string
}

export default function PreviewView({
  grantId,
  grantTitle,
  agency,
  closeDate,
  draft,
}: Props) {
  const [exporting, setExporting] = useState(false)
  const [error,     setError]     = useState<string | null>(null)

  async function handleExport() {
    setError(null)
    setExporting(true)
    try {
      const res = await fetch(`/api/proposals/${grantId}/pdf`, { method: "GET" })
      if (!res.ok) {
        const text = await res.text().catch(() => "")
        throw new Error(text || `Export failed (${res.status})`)
      }
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement("a")
      a.href     = url
      a.download = `${slugify(grantTitle).slice(0, 80)}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown error"
      setError(reason)
    } finally {
      setExporting(false)
    }
  }

  const isEmpty = draft.trim().length === 0

  return (
    <div className="h-full overflow-y-auto bg-[#0a0a0a]">
      <div className="max-w-3xl mx-auto px-8 py-8">
        {/* Action bar */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-2 text-[11px] text-zinc-500">
            <FileText className="w-3.5 h-3.5" />
            <span className="uppercase tracking-[0.12em] font-mono">Document Preview</span>
          </div>
          <button
            onClick={handleExport}
            disabled={exporting || isEmpty}
            className="flex items-center gap-1.5 px-4 py-2 bg-accent text-white text-[11px] uppercase tracking-[0.15em] hover:bg-[#1a5f8f] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="w-3 h-3" />
            {exporting ? "Compiling PDF…" : "Export to PDF"}
          </button>
        </div>

        {error && (
          <div className="mb-6 border border-red-900/50 bg-red-950/20 px-4 py-2.5 text-[11px] font-mono text-red-300">
            {error}
          </div>
        )}

        {isEmpty ? (
          <div className="text-center py-20">
            <FileText className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
            <p className="text-sm text-zinc-500">
              No draft yet. Generate a first draft from the Edit tab.
            </p>
          </div>
        ) : (
          <article className="prose-proposal">
            {/* Title block */}
            <h1 className="text-3xl font-bold mb-1 text-foreground leading-tight">
              {grantTitle}
            </h1>
            <p className="text-[11px] text-zinc-500 uppercase tracking-[0.15em] font-mono mb-8">
              {agency ?? "—"}{closeDate ? ` · Due ${closeDate}` : ""}
            </p>

            {/* Rendered content (serif body) */}
            <div className="font-serif text-zinc-100">
              <MarkdownRender text={draft} />
            </div>
          </article>
        )}
      </div>
    </div>
  )
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}
