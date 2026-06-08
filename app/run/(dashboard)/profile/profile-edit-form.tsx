"use client"

import { useActionState } from "react"
import { updateProfile, type ProfileState } from "./actions"
import type { Researcher } from "@/lib/types/database"

export default function ProfileEditForm({ researcher }: { researcher: Researcher }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {})

  return (
    <section className="border border-border">
      <div className="px-4 py-3 border-b border-border bg-muted flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Research Configuration
        </h2>
        {state.saved && (
          <span className="text-[10px] text-accent uppercase tracking-[0.1em]">Saved</span>
        )}
      </div>

      <form action={action} className="p-4 space-y-3">
        <Field
          id="institution"
          label="Institution"
          name="institution"
          defaultValue={researcher.institution ?? ""}
          placeholder="e.g. Massachusetts Institute of Technology"
        />
        <Field
          id="research_directorate"
          label="Research Directorate"
          name="research_directorate"
          defaultValue={researcher.research_directorate ?? ""}
          placeholder="e.g. NSF Biology · NIH Cancer · DOE Energy Sciences"
        />

        {state.error && (
          <p className="text-[11px] text-red-400">{state.error}</p>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={pending}
            className="px-5 py-2 bg-accent text-white text-[11px] uppercase tracking-[0.15em] hover:bg-[#1a5f8f] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </section>
  )
}

function Field({
  id,
  label,
  name,
  defaultValue,
  placeholder,
}: {
  id: string
  label: string
  name: string
  defaultValue: string
  placeholder: string
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[11px] uppercase tracking-[0.1em] text-muted-foreground mb-1.5"
      >
        {label}
      </label>
      <input
        id={id}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full bg-background border border-border px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent"
      />
    </div>
  )
}
