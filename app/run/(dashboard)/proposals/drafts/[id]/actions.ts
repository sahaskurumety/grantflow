"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import type { ProposalRevision } from "@/lib/types/database"

// ── Manual save (no revision row) ─────────────────────────────────────────────

export async function saveDraft(
  proposalId: string,
  draft: string,
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const content = { draft, generated_at: new Date().toISOString() }

  const { error } = await supabase
    .from("proposals")
    .update({ content })
    .eq("id", proposalId)
    .eq("user_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/proposals")
  return {}
}

// ── Save + record a revision (generation or refinement) ───────────────────────

export async function saveAndRecordRevision(
  proposalId: string,
  draft: string,
  kind: "generation" | "refinement",
  instruction: string | null = null,
): Promise<{ revision?: ProposalRevision; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const content = { draft, generated_at: new Date().toISOString() }

  const { error: updateErr } = await supabase
    .from("proposals")
    .update({ content })
    .eq("id", proposalId)
    .eq("user_id", user.id)
  if (updateErr) return { error: updateErr.message }

  const { data: revision, error: insertErr } = await supabase
    .from("proposal_revisions")
    .insert({
      proposal_id: proposalId,
      user_id:     user.id,
      content:     draft,
      instruction,
      kind,
    })
    .select("*")
    .single()

  if (insertErr || !revision) {
    return { error: insertErr?.message ?? "Could not record revision" }
  }

  revalidatePath("/proposals")
  return { revision }
}

// ── Status: Mark as Ready (draft → in_review) ─────────────────────────────────

export async function markAsReady(
  proposalId: string,
): Promise<{ status?: "in_review"; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { error } = await supabase
    .from("proposals")
    .update({ status: "in_review" })
    .eq("id", proposalId)
    .eq("user_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/proposals")
  return { status: "in_review" }
}

export async function reopenDraft(
  proposalId: string,
): Promise<{ status?: "draft"; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { error } = await supabase
    .from("proposals")
    .update({ status: "draft" })
    .eq("id", proposalId)
    .eq("user_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/proposals")
  return { status: "draft" }
}
