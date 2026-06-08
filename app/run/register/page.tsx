"use client"

import { useActionState } from "react"
import Link from "next/link"
import { register, type AuthState } from "../actions"

export default function RegisterPage() {
  const [state, action, isPending] = useActionState(register, null as AuthState)

  return (
    <div className="w-[360px] border border-border bg-muted">
      <div className="h-0.5 bg-accent" />
      <div className="p-8">
        <div className="mb-7">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-3">
            GrantFlow
          </p>
          <h1 className="text-sm font-semibold text-foreground">Create account</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Set up your researcher profile
          </p>
        </div>

        <form action={action} className="space-y-4">
          <div>
            <label
              htmlFor="display_name"
              className="block text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5"
            >
              Full Name
            </label>
            <input
              id="display_name"
              name="display_name"
              type="text"
              required
              autoComplete="name"
              placeholder="Dr. Ada Lovelace"
              className="w-full bg-background border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="pi@university.edu"
              className="w-full bg-background border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5"
            >
              Password
              <span className="ml-2 normal-case tracking-normal text-[10px]">
                (min. 8 characters)
              </span>
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full bg-background border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </div>

          {state?.error && (
            <p className="text-xs text-destructive">{state.error}</p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-accent text-white text-[11px] uppercase tracking-[0.15em] py-2.5 hover:bg-[#1a5f8f] disabled:opacity-50 disabled:cursor-not-allowed transition-colors mt-2"
          >
            {isPending ? "Creating account…" : "Create account"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-border">
          <p className="text-xs text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-accent hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
