import { z } from "zod"

export const ResearcherSchema = z.object({
  display_name: z.string().min(1).max(200),
  institution: z.string().max(200).optional(),
  department: z.string().max(200).optional(),
  orcid_id: z.string().regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/, "Invalid ORCID format").optional(),
  scholar_url: z.string().url("Invalid URL").optional(),
})

export const RFPSchema = z.object({
  title: z.string().min(1).max(500),
  agency: z.string().min(1).max(200),
  deadline: z.string().datetime().optional(),
  raw_text: z.string().optional(),
})

export const GrantSchema = z.object({
  title: z.string().min(1).max(500),
  rfp_id: z.string().uuid().optional(),
  status: z.enum(["draft", "in_review", "submitted", "awarded", "rejected"]).default("draft"),
  content: z.record(z.string(), z.unknown()).default({}),
})

export type ResearcherInput = z.infer<typeof ResearcherSchema>
export type RFPInput = z.infer<typeof RFPSchema>
export type GrantInput = z.infer<typeof GrantSchema>
