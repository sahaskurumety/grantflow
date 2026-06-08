export type { Database, Researcher, Publication, RFP, Grant, GrantIndex, GrantStatus } from "./database"

export interface AppError {
  code: string
  message: string
  details?: string
}

export interface RFPSection {
  title: string
  content: string
  requirements: string[]
  page_limit?: number
}

export interface GrantContent {
  specific_aims?: string
  research_strategy?: string
  biosketches?: string[]
  budget_justification?: string
  [key: string]: unknown
}

export interface ContextBundle {
  rfp_section: RFPSection
  capability_chunks: string[]
  researcher_bio: string
  relevant_publications: Array<{
    title: string
    abstract: string
    year: number | null
    venue: string | null
  }>
}
