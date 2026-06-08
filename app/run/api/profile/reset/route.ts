import { revalidateTag } from "next/cache"
import { createClient, createServiceClient } from "@/lib/supabase/server"

export async function DELETE(): Promise<Response> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 })

  const { data: researcher } = await supabase
    .from("researchers")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!researcher) return Response.json({ error: "Researcher not found" }, { status: 404 })

  // Service role bypasses RLS origin restriction so we can delete both orcid
  // and manual publications in one pass.
  const svc = createServiceClient()

  const { error: pubError } = await svc
    .from("publications")
    .delete()
    .eq("researcher_id", researcher.id)

  if (pubError) return Response.json({ error: pubError.message }, { status: 500 })

  const { error: indexError } = await svc
    .from("grant_index")
    .delete()
    .eq("researcher_id", researcher.id)

  if (indexError) return Response.json({ error: indexError.message }, { status: 500 })

  const { error: updateError } = await supabase
    .from("researchers")
    .update({ research_persona: null, orcid_id: null })
    .eq("id", researcher.id)

  if (updateError) return Response.json({ error: updateError.message }, { status: 500 })

  // Bust scoring caches so the grants page reflects the cleared profile.
  revalidateTag("pub-vectors",            "max")
  revalidateTag("grant-alignment-scores", "max")

  return Response.json({ ok: true })
}
