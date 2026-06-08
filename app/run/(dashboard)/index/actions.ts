"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { createClient, createServiceClient } from "@/lib/supabase/server"
import { generatePersonaFromChunks } from "@/services/ai/claude"

export async function savePersona(persona: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { error } = await supabase
    .from("researchers")
    .update({ research_persona: persona.trim() || null })
    .eq("user_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/index")
  return {}
}

export async function regeneratePersona(): Promise<{ persona?: string; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!researcher) return { error: "Researcher profile not found" }

  const { data: chunks } = await supabase
    .from("grant_index")
    .select("capability_chunk")
    .eq("researcher_id", researcher.id)
    .eq("is_active", true)

  if (!chunks || chunks.length === 0) {
    return { error: "No active chunks — toggle some chunks on first" }
  }

  let persona: string
  try {
    persona = await generatePersonaFromChunks(chunks.map(c => c.capability_chunk))
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Persona generation failed" }
  }

  const { error } = await supabase
    .from("researchers")
    .update({ research_persona: persona })
    .eq("user_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/index")
  return { persona }
}

export async function toggleChunkActive(
  chunkId: string,
  isActive: boolean,
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { error } = await supabase
    .from("grant_index")
    .update({ is_active: isActive })
    .eq("id", chunkId)

  if (error) return { error: error.message }

  return {}
}

export async function deleteResearcherDNA(): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!researcher) return { error: "Researcher profile not found" }

  const svc = createServiceClient()

  const { error: indexError } = await svc
    .from("grant_index")
    .delete()
    .eq("researcher_id", researcher.id)

  if (indexError) return { error: indexError.message }

  const { error: pubError } = await svc
    .from("publications")
    .delete()
    .eq("researcher_id", researcher.id)

  if (pubError) return { error: pubError.message }

  const { error: updateError } = await svc
    .from("researchers")
    .update({ research_persona: null, orcid_id: null })
    .eq("id", researcher.id)

  if (updateError) return { error: updateError.message }

  revalidateTag("pub-vectors", "max")
  revalidateTag("grant-alignment-scores", "max")
  revalidatePath("/index")
  revalidatePath("/dashboard")

  return {}
}
