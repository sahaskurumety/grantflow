import { type NextRequest, NextResponse } from "next/server"
import React from "react"
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer"
import { createClient } from "@/lib/supabase/server"

// ── Style (NIH/NSF flavour: Times Roman 11pt, 1-inch margins, page numbers) ──

const styles = StyleSheet.create({
  page: {
    fontFamily: "Times-Roman",
    fontSize:   11,
    paddingTop:    72,   // 1 inch = 72pt
    paddingBottom: 72,
    paddingLeft:   72,
    paddingRight:  72,
    lineHeight: 1.45,
    color: "#111",
  },
  title: {
    fontFamily: "Times-Bold",
    fontSize:   15,
    textAlign:  "center",
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: "Times-Italic",
    fontSize:   10,
    color:      "#444",
    textAlign:  "center",
    marginBottom: 22,
  },
  h1: {
    fontFamily: "Times-Bold",
    fontSize:   13,
    marginTop:    14,
    marginBottom: 6,
  },
  h2: {
    fontFamily: "Times-Bold",
    fontSize:   12,
    marginTop:    12,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  h3: {
    fontFamily: "Times-Bold",
    fontSize:   11,
    marginTop: 10,
    marginBottom: 4,
  },
  p: {
    marginBottom: 8,
    textAlign:    "justify",
  },
  li: {
    marginBottom: 4,
    marginLeft:   16,
  },
  pageNumber: {
    position: "absolute",
    bottom:   30,
    right:    72,
    fontSize: 9,
    color:    "#666",
    fontFamily: "Times-Roman",
  },
})

// ── Tiny markdown→PDF block parser ────────────────────────────────────────────

type Block =
  | { type: "h1" | "h2" | "h3"; content: string }
  | { type: "p"; content: string }
  | { type: "li"; content: string }

function stripInline(text: string): string {
  // Strip bold/italic/code markers; preserve math notation literally so users
  // can see formulas in the PDF (PDF doesn't render KaTeX).
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1$2")
}

function parseBlocks(text: string): Block[] {
  const lines = text.split("\n")
  const blocks: Block[] = []

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    const line = raw.trim()
    if (!line) continue

    if (line.startsWith("### "))  { blocks.push({ type: "h3", content: stripInline(line.slice(4)) }); continue }
    if (line.startsWith("## "))   { blocks.push({ type: "h2", content: stripInline(line.slice(3)) }); continue }
    if (line.startsWith("# "))    { blocks.push({ type: "h1", content: stripInline(line.slice(2)) }); continue }
    if (line === "---")           { continue }
    if (/^[-*]\s/.test(line))     { blocks.push({ type: "li", content: stripInline(line.replace(/^[-*]\s+/, "")) }); continue }
    if (/^\d+\.\s/.test(line))    { blocks.push({ type: "li", content: stripInline(line.replace(/^\d+\.\s+/, "")) }); continue }

    blocks.push({ type: "p", content: stripInline(line) })
  }

  return blocks
}

function ProposalDocument({
  title,
  agency,
  closeDate,
  draft,
}: {
  title:     string
  agency:    string
  closeDate: string
  draft:     string
}) {
  const blocks = parseBlocks(draft)
  return (
    <Document title={title} author="GrantFlow">
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>
          {agency}{closeDate ? ` · Due ${closeDate}` : ""}
        </Text>

        <View>
          {blocks.map((b, i) => {
            if (b.type === "h1") return <Text key={i} style={styles.h1}>{b.content}</Text>
            if (b.type === "h2") return <Text key={i} style={styles.h2}>{b.content}</Text>
            if (b.type === "h3") return <Text key={i} style={styles.h3}>{b.content}</Text>
            if (b.type === "li") return <Text key={i} style={styles.li}>• {b.content}</Text>
            return <Text key={i} style={styles.p}>{b.content}</Text>
          })}
        </View>

        <Text
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  )
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id: grantId } = await ctx.params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()
  if (!researcher) return NextResponse.json({ error: "No researcher" }, { status: 404 })

  const { data: proposal } = await supabase
    .from("proposals")
    .select("grant_title, grant_agency, grant_close_date, content")
    .eq("researcher_id", researcher.id)
    .eq("grant_id", grantId)
    .maybeSingle()

  if (!proposal) return NextResponse.json({ error: "Proposal not found" }, { status: 404 })

  const draft = ((proposal.content ?? {}) as { draft?: string }).draft ?? ""
  if (!draft.trim()) {
    return NextResponse.json({ error: "No draft content to export" }, { status: 400 })
  }

  let buffer: Buffer
  try {
    buffer = await renderToBuffer(
      <ProposalDocument
        title={proposal.grant_title}
        agency={proposal.grant_agency ?? ""}
        closeDate={proposal.grant_close_date ?? ""}
        draft={draft}
      />,
    )
  } catch (err) {
    console.error("[pdf api] renderToBuffer failed:", err)
    return NextResponse.json(
      { error: "PDF compilation failed — see server logs" },
      { status: 500 },
    )
  }

  const filename = slugify(proposal.grant_title).slice(0, 80) || "proposal"

  return new Response(buffer as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      "Cache-Control":       "no-store",
    },
  })
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}
