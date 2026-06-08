-- Proposals: persisted drafts the user is working on, scoped per (researcher, grant)
-- A user can only have one in-flight proposal per grant_id, enforced by the unique
-- constraint. Reopening "Draft Proposal" on the same grant returns the existing row.

CREATE TABLE public.proposals (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  researcher_id    uuid NOT NULL REFERENCES public.researchers(id) ON DELETE CASCADE,
  grant_id         text NOT NULL,
  grant_number     text,
  grant_title      text NOT NULL,
  grant_agency     text,
  grant_close_date text,
  status           text NOT NULL DEFAULT 'draft'
                   CHECK (status IN ('draft','in_review','submitted','archived')),
  content          jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (researcher_id, grant_id)
);

CREATE INDEX proposals_user_idx       ON public.proposals (user_id);
CREATE INDEX proposals_researcher_idx ON public.proposals (researcher_id);
CREATE INDEX proposals_grant_idx      ON public.proposals (grant_id);

CREATE TRIGGER proposals_updated_at
  BEFORE UPDATE ON public.proposals
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "proposals_select_own" ON public.proposals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "proposals_insert_own" ON public.proposals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "proposals_update_own" ON public.proposals
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "proposals_delete_own" ON public.proposals
  FOR DELETE USING (auth.uid() = user_id);
