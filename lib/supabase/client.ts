"use client"

import { createBrowserClient } from "@supabase/ssr"
import type { Database } from "@/lib/types/database"
import { assertEnv } from "@/lib/utils"

export function createClient() {
  const url     = assertEnv("NEXT_PUBLIC_SUPABASE_URL")
  const anonKey = assertEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
  return createBrowserClient<Database>(url, anonKey)
}
