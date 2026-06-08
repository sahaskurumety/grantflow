"use server"

import { revalidateTag } from "next/cache"
import { createClient } from "@/lib/supabase/server"

export async function refreshGrantScores() {
  revalidateTag("grant-alignment-scores", "max")
  revalidateTag("pub-vectors", "max")
  revalidateTag("grant-vectors", "max")
}

export async function createProposal(input: {
  grant_id: string
  grant_number: string
  grant_title: string
  grant_agency: string
  grant_close_date: string
}): Promise<{ proposalId?: string; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!researcher) return { error: "Researcher profile not found" }

  // Reuse the existing draft if one was already opened for this grant.
  const { data: existing } = await supabase
    .from("proposals")
    .select("id")
    .eq("researcher_id", researcher.id)
    .eq("grant_id", input.grant_id)
    .maybeSingle()

  if (existing) return { proposalId: existing.id }

  const { data: created, error } = await supabase
    .from("proposals")
    .insert({
      user_id:          user.id,
      researcher_id:    researcher.id,
      grant_id:         input.grant_id,
      grant_number:     input.grant_number,
      grant_title:      input.grant_title,
      grant_agency:     input.grant_agency,
      grant_close_date: input.grant_close_date,
    })
    .select("id")
    .single()

  if (error || !created) return { error: error?.message ?? "Insert failed" }

  return { proposalId: created.id }
}
