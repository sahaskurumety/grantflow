const ORCID_API = "https://pub.orcid.org/v3.0"

interface OrcidWork {
  title: string
  year: number | null
  doi: string | null
  journal: string | null
}

interface OrcidProfile {
  display_name: string
  works: OrcidWork[]
}

export async function fetchOrcidProfile(orcidId: string): Promise<OrcidProfile> {
  const headers = { Accept: "application/json" }

  const [recordRes, worksRes] = await Promise.all([
    fetch(`${ORCID_API}/${orcidId}/record`, { headers }),
    fetch(`${ORCID_API}/${orcidId}/works`, { headers }),
  ])

  if (!recordRes.ok) throw new Error(`ORCID record fetch failed: ${recordRes.status}`)
  if (!worksRes.ok) throw new Error(`ORCID works fetch failed: ${worksRes.status}`)

  const record = await recordRes.json()
  const worksData = await worksRes.json()

  const givenName = record?.person?.name?.["given-names"]?.value ?? ""
  const familyName = record?.person?.name?.["family-name"]?.value ?? ""
  const display_name = `${givenName} ${familyName}`.trim()

  const works: OrcidWork[] = (worksData?.group ?? []).map((group: unknown) => {
    const g = group as { "work-summary": Array<Record<string, unknown>> }
    const summary = g["work-summary"]?.[0] ?? {}
    const titleVal = summary?.title as { title?: { value?: string } } | undefined
    const pubDate = summary?.["publication-date"] as { year?: { value?: string } } | undefined
    const exIds = summary?.["external-ids"] as { "external-id"?: Array<{ "external-id-type"?: string; "external-id-value"?: string }> } | undefined
    const doi = exIds?.["external-id"]?.find((e) => e["external-id-type"] === "doi")?.["external-id-value"] ?? null
    const journalTitle = summary?.["journal-title"] as { value?: string } | undefined

    return {
      title: titleVal?.title?.value ?? "Untitled",
      year: pubDate?.year?.value ? parseInt(pubDate.year.value, 10) : null,
      doi,
      journal: journalTitle?.value ?? null,
    }
  })

  return { display_name, works }
}
