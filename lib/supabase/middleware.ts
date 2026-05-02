import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import type { Database } from "@/lib/types/database"

export async function updateSession(request: NextRequest) {
  // Server Actions carry a `next-action` header. Running auth logic against
  // them interferes with the action response and causes "Unexpected response"
  // / stalling errors — let them pass straight through.
  if (request.headers.has("next-action")) return NextResponse.next({ request })

  const { pathname } = request.nextUrl

  const isAuthRoute = pathname.startsWith("/login") || pathname.startsWith("/register")
  const isApiRoute  = pathname.startsWith("/api/")

  // API routes authenticate themselves — never redirect them to HTML login page
  if (isApiRoute) return NextResponse.next({ request })

  // ── Safe-Refresh: skip the Supabase network call when there is no session
  // cookie at all.  Supabase SSR names its cookies "sb-<ref>-auth-token*".
  const hasSessionCookie = request.cookies
    .getAll()
    .some(c => c.name.startsWith("sb-") && c.name.includes("auth-token"))

  if (!hasSessionCookie) {
    if (!isAuthRoute) {
      console.log(`[proxy] no session cookie → /login  (from: ${pathname})`)
      const url = request.nextUrl.clone()
      url.pathname = "/login"
      return NextResponse.redirect(url)
    }
    // No cookie on an auth route → let it render (login / register page)
    return NextResponse.next({ request })
  }

  // ── Cookie exists: verify with Supabase and refresh if needed ────────────
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // Write refreshed tokens back onto the *request* so downstream
          // Server Components see the new values within the same request.
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set({ name, value, ...options })
          )
          // Then write them onto the *response* so the browser saves them.
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set({ name, value, ...options })
          )
        },
      },
    }
  )

  let user: { id: string } | null = null
  try {
    const { data } = await supabase.auth.getUser()
    user = data.user
  } catch (err) {
    // Supabase unreachable (paused project, network outage, etc.).
    // Pass the request through rather than boot the user to /login —
    // the page-level auth checks will handle truly invalid sessions.
    console.log(`[proxy] getUser() threw → pass-through  (from: ${pathname}, error: ${err instanceof Error ? err.message : err})`)
    return supabaseResponse
  }

  if (!user && !isAuthRoute) {
    console.log(`[proxy] getUser() → null → /login  (from: ${pathname}, had cookie: true)`)
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    return NextResponse.redirect(url)
  }

  if (user && isAuthRoute) {
    const url = request.nextUrl.clone()
    url.pathname = "/dashboard"
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
