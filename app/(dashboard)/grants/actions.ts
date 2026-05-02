"use server"

import { revalidateTag } from "next/cache"

export async function refreshGrantScores() {
  revalidateTag("grant-alignment-scores", "max")
  revalidateTag("pub-vectors", "max")
  revalidateTag("grant-vectors", "max")
}
