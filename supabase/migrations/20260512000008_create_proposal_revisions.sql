-- Revision history for proposal drafts.
-- Every generation/refinement appends a new row; manual textarea edits do not.
-- The latest draft text mirrors proposals.content.draft for fast page loads;
-- this table is the source of truth for restoring older versions.

CREATE TABLE public.proposal_revisions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id  uuid NOT NULL REFERENCES public.proposals(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content      text NOT NULL,
  instruction  text,
  kind         text NOT NULL DEFAULT 'generation'
               CHECK (kind IN ('generation','refinement','manual')),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX proposal_revisions_proposal_idx
  ON public.proposal_revisions (proposal_id, created_at DESC);

ALTER TABLE public.proposal_revisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "proposal_revisions_select_own" ON public.proposal_revisions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "proposal_revisions_insert_own" ON public.proposal_revisions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "proposal_revisions_delete_own" ON public.proposal_revisions
  FOR DELETE USING (auth.uid() = user_id);
