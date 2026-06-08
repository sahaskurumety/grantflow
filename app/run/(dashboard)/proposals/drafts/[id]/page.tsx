import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { matchActiveChunks, type MatchedChunk } from "@/services/rag/match-chunks"
import DraftLayout from "./draft-layout"

export const dynamic = "force-dynamic"

interface PageProps {
  params: Promise<{ id: string }>
}

interface DraftContent {
  draft?: string
  generated_at?: string
}

export default async function DraftProposalPage({ params }: PageProps) {
  const { id: grantId } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id, research_persona, display_name, institution")
    .eq("user_id", user.id)
    .maybeSingle()
  if (!researcher) redirect("/profile")

  const { data: proposal } = await supabase
    .from("proposals")
    .select("*")
    .eq("researcher_id", researcher.id)
    .eq("grant_id", grantId)
    .maybeSingle()

  if (!proposal) notFound()

  // Pull the top-k active DNA chunks that match this grant
  let matchedChunks: MatchedChunk[] = []
  try {
    const queryText = `${proposal.grant_title} · ${proposal.grant_agency ?? ""}`
    matchedChunks = await matchActiveChunks(supabase, researcher.id, queryText, 8)
  } catch (err) {
    console.error("[draft page] matchActiveChunks failed:", err)
  }

  // Pull revision history (most recent 50)
  const { data: revisionsData } = await supabase
    .from("proposal_revisions")
    .select("*")
    .eq("proposal_id", proposal.id)
    .order("created_at", { ascending: false })
    .limit(50)

  const initialRevisions = revisionsData ?? []
  const detailUrl    = `https://www.grants.gov/search-results-detail/${proposal.grant_id}`
  const content      = (proposal.content ?? {}) as DraftContent
  const initialDraft = content.draft ?? ""

  return (
    <DraftLayout
      proposal={proposal}
      detailUrl={detailUrl}
      matchedChunks={matchedChunks}
      hasPersona={!!researcher.research_persona}
      initialDraft={initialDraft}
      initialRevisions={initialRevisions}
    />
  )
}
