import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import type { Database } from "@/lib/types/database"
import { assertEnv } from "@/lib/utils"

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
