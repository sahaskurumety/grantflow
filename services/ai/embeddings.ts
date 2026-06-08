import { assertEnv } from "@/lib/utils"

const VOYAGE_API = "https://api.voyageai.com/v1/embeddings"
const EMBED_MODEL = "voyage-3-large"

interface VoyageResponse {
  data: Array<{ embedding: number[] }>
}

export async function embedText(text: string): Promise<number[]> {
  const apiKey = assertEnv("VOYAGE_API_KEY")

  const res = await fetch(VOYAGE_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ input: text, model: EMBED_MODEL }),
  })

  if (!res.ok) {
    const error = await res.text()
    throw new Error(`Voyage embedding error: ${error}`)
  }

  const data = (await res.json()) as VoyageResponse
  return data.data[0].embedding
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  const apiKey = assertEnv("VOYAGE_API_KEY")

  const res = await fetch(VOYAGE_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ input: texts, model: EMBED_MODEL }),
  })

  if (!res.ok) {
    const error = await res.text()
    throw new Error(`Voyage batch embedding error: ${error}`)
  }

  const data = (await res.json()) as VoyageResponse
  return data.data.map((d) => d.embedding)
}
