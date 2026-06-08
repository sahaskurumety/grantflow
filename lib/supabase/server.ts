import { createServerClient } from "@supabase/ssr"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"
import type { Database } from "@/lib/types/database"
import { assertEnv } from "@/lib/utils"

// Bypasses RLS — use only in server-side API routes for privileged operations.
export function createServiceClient() {
  return createSupabaseClient<Database>(
    assertEnv("NEXT_PUBLIC_SUPABASE_URL"),
    assertEnv("SUPABASE_SERVICE_ROLE_KEY"),
  )
}

export async function createClient() {
  const url     = assertEnv("NEXT_PUBLIC_SUPABASE_URL")
  const anonKey = assertEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
  const cookieStore = await cookies()

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          // Spread options as a ResponseCookie object so path, httpOnly,
          // sameSite, maxAge, etc. are all forwarded — not just name+value.
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set({ name, value, ...options })
          )
        } catch {
          // Throws in Server Component context (read-only); the proxy
          // middleware handles token refresh on every response.
        }
      },
    },
  })
}
