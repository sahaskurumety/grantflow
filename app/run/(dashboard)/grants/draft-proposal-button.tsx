"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { FileEdit } from "lucide-react"
import { createProposal } from "./actions"

interface GrantInput {
  grant_id: string
  grant_number: string
  grant_title: string
  grant_agency: string
  grant_close_date: string
}

export default function DraftProposalButton({ grant }: { grant: GrantInput }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    startTransition(async () => {
      const res = await createProposal(grant)
      if (res.error) {
        console.error("Failed to create proposal:", res.error)
        return
      }
      router.push(`/proposals/drafts/${grant.grant_id}`)
    })
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      className="flex items-center justify-center gap-1.5 px-2.5 py-1 bg-accent text-white text-[10px] uppercase tracking-[0.12em] font-semibold hover:bg-[#1a5f8f] disabled:opacity-50 disabled:cursor-not-allowed transition-colors w-full"
    >
      <FileEdit className="w-3 h-3" />
      {isPending ? "Opening…" : "Draft"}
    </button>
  )
}
