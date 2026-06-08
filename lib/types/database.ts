export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      researchers: {
        Row: {
          id: string
          user_id: string
          orcid_id: string | null
          scholar_url: string | null
          display_name: string
          institution: string | null
          department: string | null
          research_directorate: string | null
          research_persona: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          orcid_id?: string | null
          scholar_url?: string | null
          display_name: string
          institution?: string | null
          department?: string | null
          research_directorate?: string | null
          research_persona?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          orcid_id?: string | null
          scholar_url?: string | null
          display_name?: string
          institution?: string | null
          department?: string | null
          research_directorate?: string | null
          research_persona?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      publications: {
        Row: {
          id: string
          researcher_id: string
          title: string
          abstract: string | null
          year: number | null
          venue: string | null
          doi: string | null
          embedding: string | null
          origin: "orcid" | "manual"
          created_at: string
        }
        Insert: {
          id?: string
          researcher_id: string
          title: string
          abstract?: string | null
          year?: number | null
          venue?: string | null
          doi?: string | null
          embedding?: string | null
          origin?: "orcid" | "manual"
          created_at?: string
        }
        Update: {
          id?: string
          researcher_id?: string
          title?: string
          abstract?: string | null
          year?: number | null
          venue?: string | null
          doi?: string | null
          embedding?: string | null
          origin?: "orcid" | "manual"
          created_at?: string
        }
        Relationships: []
      }
      rfps: {
        Row: {
          id: string
          title: string
          agency: string
          deadline: string | null
          raw_text: string | null
          sections: Json
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          agency: string
          deadline?: string | null
          raw_text?: string | null
          sections?: Json
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          agency?: string
          deadline?: string | null
          raw_text?: string | null
          sections?: Json
          created_at?: string
        }
        Relationships: []
      }
      grants: {
        Row: {
          id: string
          researcher_id: string
          rfp_id: string | null
          title: string
          status: "draft" | "in_review" | "submitted" | "awarded" | "rejected"
          content: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          researcher_id: string
          rfp_id?: string | null
          title: string
          status?: "draft" | "in_review" | "submitted" | "awarded" | "rejected"
          content?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          researcher_id?: string
          rfp_id?: string | null
          title?: string
          status?: "draft" | "in_review" | "submitted" | "awarded" | "rejected"
          content?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      proposals: {
        Row: {
          id: string
          user_id: string
          researcher_id: string
          grant_id: string
          grant_number: string | null
          grant_title: string
          grant_agency: string | null
          grant_close_date: string | null
          status: "draft" | "in_review" | "submitted" | "archived"
          content: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          researcher_id: string
          grant_id: string
          grant_number?: string | null
          grant_title: string
          grant_agency?: string | null
          grant_close_date?: string | null
          status?: "draft" | "in_review" | "submitted" | "archived"
          content?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          researcher_id?: string
          grant_id?: string
          grant_number?: string | null
          grant_title?: string
          grant_agency?: string | null
          grant_close_date?: string | null
          status?: "draft" | "in_review" | "submitted" | "archived"
          content?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      proposal_revisions: {
        Row: {
          id: string
          proposal_id: string
          user_id: string
          content: string
          instruction: string | null
          kind: "generation" | "refinement" | "manual"
          created_at: string
        }
        Insert: {
          id?: string
          proposal_id: string
          user_id: string
          content: string
          instruction?: string | null
          kind?: "generation" | "refinement" | "manual"
          created_at?: string
        }
        Update: {
          id?: string
          proposal_id?: string
          user_id?: string
          content?: string
          instruction?: string | null
          kind?: "generation" | "refinement" | "manual"
          created_at?: string
        }
        Relationships: []
      }
      grant_index: {
        Row: {
          id: string
          rfp_id: string | null
          researcher_id: string
          capability_chunk: string
          source_title: string | null
          embedding: string | null
          score: number | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          rfp_id?: string | null
          researcher_id: string
          capability_chunk: string
          source_title?: string | null
          embedding?: string | null
          score?: number | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          rfp_id?: string | null
          researcher_id?: string
          capability_chunk?: string
          source_title?: string | null
          embedding?: string | null
          score?: number | null
          is_active?: boolean
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      match_grant_index: {
        Args: {
          query_embedding: number[]
          researcher_id: string
          match_count: number
        }
        Returns: Array<{
          id: string
          capability_chunk: string
          rfp_id: string
          score: number
        }>
      }
    }
    Enums: {
      grant_status: "draft" | "in_review" | "submitted" | "awarded" | "rejected"
    }
  }
}

export type Researcher = Database["public"]["Tables"]["researchers"]["Row"]
export type Publication = Database["public"]["Tables"]["publications"]["Row"]
export type RFP = Database["public"]["Tables"]["rfps"]["Row"]
export type Grant = Database["public"]["Tables"]["grants"]["Row"]
export type GrantIndex = Database["public"]["Tables"]["grant_index"]["Row"]
export type Proposal = Database["public"]["Tables"]["proposals"]["Row"]
export type ProposalRevision = Database["public"]["Tables"]["proposal_revisions"]["Row"]
export type GrantStatus = Database["public"]["Enums"]["grant_status"]
