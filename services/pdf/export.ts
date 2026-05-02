import { Document, Page, Text, View, StyleSheet, pdf, type DocumentProps } from "@react-pdf/renderer"
import type { Grant, Researcher } from "@/lib/types"
import type { GrantContent } from "@/lib/types"
import { createElement, type ReactElement } from "react"

const styles = StyleSheet.create({
  page: {
    fontFamily: "Times-Roman",
    fontSize: 12,
    margin: 72,
    lineHeight: 1.5,
  },
  title: {
    fontSize: 16,
    fontFamily: "Times-Bold",
    marginBottom: 12,
    textAlign: "center",
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Times-Bold",
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    paddingBottom: 2,
  },
  body: {
    fontSize: 12,
    textAlign: "justify",
  },
})

function GrantDocument({ grant, researcher }: { grant: Grant; researcher: Researcher }) {
  const content = grant.content as GrantContent
  const sections = Object.entries(content).filter(([, v]) => typeof v === "string")

  return createElement(
    Document,
    null,
    createElement(
      Page,
      { size: "LETTER", style: styles.page },
      createElement(View, { style: styles.title }, createElement(Text, null, grant.title)),
      createElement(Text, null, `PI: ${researcher.display_name}`),
      createElement(Text, null, `Institution: ${researcher.institution ?? ""}`),
      ...sections.map(([key, value]) =>
        createElement(
          View,
          { key, style: styles.section },
          createElement(
            View,
            { style: styles.sectionTitle },
            createElement(Text, null, formatSectionTitle(key))
          ),
          createElement(View, { style: styles.body }, createElement(Text, null, String(value)))
        )
      )
    )
  )
}

export async function exportGrantToPdf(
  grant: Grant,
  researcher: Researcher
): Promise<Uint8Array> {
  const doc = createElement(GrantDocument, { grant, researcher }) as ReactElement<DocumentProps>
  const instance = pdf(doc)
  const blob = await instance.toBlob()
  return new Uint8Array(await blob.arrayBuffer())
}

function formatSectionTitle(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
