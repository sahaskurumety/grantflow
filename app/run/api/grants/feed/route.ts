import { fetchGrantsFeed } from "@/services/grants/feed"

export async function GET(): Promise<Response> {
  try {
    const grants = await fetchGrantsFeed()
    return Response.json({ grants })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error"
    return Response.json({ error: message }, { status: 502 })
  }
}
