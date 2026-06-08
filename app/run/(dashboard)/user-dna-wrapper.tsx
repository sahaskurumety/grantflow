import { createClient } from "@/lib/supabase/server"

export default async function UserDNAWrapper() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: researcher } = await supabase
    .from("researchers")
    .select("display_name")
    .eq("user_id", user.id)
    .maybeSingle()

  const name = researcher?.display_name ?? user.email ?? ""
  if (!name) return null

  return (
    <div className="px-3 py-1.5 mb-1">
      <p className="text-[11px] text-zinc-400 truncate">{name}</p>
    </div>
  )
}
