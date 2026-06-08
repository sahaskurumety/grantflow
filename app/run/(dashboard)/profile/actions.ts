"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

export interface ProfileState {
  error?: string
  saved?: boolean
}

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const institution          = (formData.get("institution")          as string | null) ?? ""
  const research_directorate = (formData.get("research_directorate") as string | null) ?? ""

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated" }

  const { error } = await supabase
    .from("researchers")
    .update({ institution, research_directorate })
    .eq("user_id", user.id)

  if (error) return { error: error.message }

  revalidatePath("/profile")
  return { saved: true }
}
