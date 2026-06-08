"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export type AuthState = { error: string } | null

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email    = formData.get("email") as string
  const password = formData.get("password") as string

  let destination: string | undefined

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    destination = "/dashboard"
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error"
    return { error: `Login failed: ${message}` }
  }

  // redirect() throws a special NEXT_REDIRECT error — must live outside try/catch
  redirect(destination)
}

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email       = formData.get("email") as string
  const password    = formData.get("password") as string
  const displayName = (formData.get("display_name") as string)?.trim()

  if (!displayName) return { error: "Full name is required" }

  let destination: string | undefined

  try {
    const supabase = await createClient()

    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return { error: error.message }
    if (!data.user) return { error: "Registration failed — please try again" }

    const { error: profileError } = await supabase
      .from("researchers")
      .insert({ user_id: data.user.id, display_name: displayName })

    if (profileError) return { error: profileError.message }
    destination = "/dashboard"
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error"
    return { error: `Registration failed: ${message}` }
  }

  redirect(destination)
}

export async function logout() {
  let destination: string

  try {
    const supabase = await createClient()
    await supabase.auth.signOut()
    destination = "/login"
  } catch {
    destination = "/login"
  }

  redirect(destination)
}
