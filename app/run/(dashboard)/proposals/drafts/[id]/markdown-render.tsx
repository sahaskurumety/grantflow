"use client"

import { InlineMath, BlockMath } from "react-katex"
import "katex/dist/katex.min.css"

type Block =
  | { type: "h1" | "h2" | "h3"; content: string }
  | { type: "p"; content: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "math"; content: string }
  | { type: "hr" }

export function MarkdownRender({ text }: { text: string }) {
  const blocks = parseBlocks(text)
  return <>{blocks.map((b, i) => renderBlock(b, i))}</>
}

function isBlockStart(line: string): boolean {
  if (/^#{1,3}\s/.test(line)) return true
  if (line.trim().startsWith("$$")) return true
  if (line.trim() === "---") return true
  if (/^[-*]\s/.test(line)) return true
  if (/^\d+\.\s/.test(line)) return true
  return false
}

function parseBlocks(text: string): Block[] {
  const lines = text.split("\n")
  const blocks: Block[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.trim() === "") { i++; continue }

    // Headings
    if (line.startsWith("### ")) { blocks.push({ type: "h3", content: line.slice(4).trim() }); i++; continue }
    if (line.startsWith("## "))  { blocks.push({ type: "h2", content: line.slice(3).trim() }); i++; continue }
    if (line.startsWith("# "))   { blocks.push({ type: "h1", content: line.slice(2).trim() }); i++; continue }

    // Horizontal rule
    if (line.trim() === "---") { blocks.push({ type: "hr" }); i++; continue }

    // Block math $$...$$
    if (line.trim().startsWith("$$")) {
      const stripped = line.trim()
      if (stripped.length > 4 && stripped.endsWith("$$")) {
        blocks.push({ type: "math", content: stripped.slice(2, -2).trim() })
        i++
        continue
      }
      const mathLines: string[] = [stripped.slice(2)]
      i++
      while (i < lines.length && !lines[i].trim().endsWith("$$")) {
        mathLines.push(lines[i])
        i++
      }
      if (i < lines.length) {
        mathLines.push(lines[i].trim().replace(/\$\$$/, ""))
        i++
      }
      blocks.push({ type: "math", content: mathLines.join("\n").trim() })
      continue
    }

    // Unordered list
    if (/^[-*]\s/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ""))
        i++
      }
      blocks.push({ type: "ul", items })
      continue
    }

    // Ordered list
    if (/^\d+\.\s/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ""))
        i++
      }
      blocks.push({ type: "ol", items })
      continue
    }

    // Paragraph: join soft-wrapped lines until blank/block-start
    const paraLines: string[] = []
    while (i < lines.length && lines[i].trim() !== "" && !isBlockStart(lines[i])) {
      paraLines.push(lines[i])
      i++
    }
    blocks.push({ type: "p", content: paraLines.join(" ") })
  }

  return blocks
}

function renderBlock(block: Block, key: number): React.ReactNode {
  switch (block.type) {
    case "h1":
      return <h1 key={key} className="text-2xl font-bold mt-8 mb-3 text-foreground">{renderInline(block.content)}</h1>
    case "h2":
      return <h2 key={key} className="text-xl font-bold mt-7 mb-3 pb-1 border-b border-zinc-800 text-foreground">{renderInline(block.content)}</h2>
    case "h3":
      return <h3 key={key} className="text-base font-semibold mt-5 mb-2 text-foreground">{renderInline(block.content)}</h3>
    case "p":
      return <p key={key} className="mb-4 leading-7 text-zinc-200">{renderInline(block.content)}</p>
    case "ul":
      return (
        <ul key={key} className="list-disc pl-6 mb-4 space-y-1.5 text-zinc-200 leading-7">
          {block.items.map((item, i) => <li key={i}>{renderInline(item)}</li>)}
        </ul>
      )
    case "ol":
      return (
        <ol key={key} className="list-decimal pl-6 mb-4 space-y-1.5 text-zinc-200 leading-7">
          {block.items.map((item, i) => <li key={i}>{renderInline(item)}</li>)}
        </ol>
      )
    case "math":
      return (
        <div key={key} className="my-5 overflow-x-auto py-2">
          <BlockMath math={block.content} />
        </div>
      )
    case "hr":
      return <hr key={key} className="my-8 border-zinc-700" />
  }
}

function renderInline(text: string): React.ReactNode[] {
  type Token = { type: "math" | "bold" | "italic" | "code" | "plain"; value: string }
  const tokens: Token[] = []
  let i = 0
  let plain = ""

  const flush = () => {
    if (plain.length > 0) {
      tokens.push({ type: "plain", value: plain })
      plain = ""
    }
  }

  while (i < text.length) {
    // Inline math $...$
    if (text[i] === "$" && text.slice(i, i + 2) !== "$$") {
      const end = text.indexOf("$", i + 1)
      if (end !== -1 && end > i + 1) {
        flush()
        tokens.push({ type: "math", value: text.slice(i + 1, end) })
        i = end + 1
        continue
      }
    }
    // Bold **...**
    if (text.slice(i, i + 2) === "**") {
      const end = text.indexOf("**", i + 2)
      if (end !== -1) {
        flush()
        tokens.push({ type: "bold", value: text.slice(i + 2, end) })
        i = end + 2
        continue
      }
    }
    // Italic *...*  (not adjacent to space)
    if (text[i] === "*" && text[i + 1] !== "*") {
      const end = text.indexOf("*", i + 1)
      if (end !== -1 && text[end - 1] !== " " && text[i + 1] !== " ") {
        flush()
        tokens.push({ type: "italic", value: text.slice(i + 1, end) })
        i = end + 1
        continue
      }
    }
    // Inline code `...`
    if (text[i] === "`") {
      const end = text.indexOf("`", i + 1)
      if (end !== -1) {
        flush()
        tokens.push({ type: "code", value: text.slice(i + 1, end) })
        i = end + 1
        continue
      }
    }
    plain += text[i]
    i++
  }
  flush()

  return tokens.map((t, idx) => {
    if (t.type === "math")   return <InlineMath key={idx} math={t.value} />
    if (t.type === "bold")   return <strong key={idx} className="font-semibold text-foreground">{t.value}</strong>
    if (t.type === "italic") return <em key={idx} className="italic">{t.value}</em>
    if (t.type === "code")   return <code key={idx} className="font-mono text-[0.9em] px-1 py-0.5 bg-zinc-900 text-emerald-300 rounded">{t.value}</code>
    return <span key={idx}>{t.value}</span>
  })
}
