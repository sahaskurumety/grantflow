-- Add origin column to publications
-- 'orcid'  = synced from ORCID public API (verified)
-- 'manual' = uploaded via BibTeX / Google Scholar export

ALTER TABLE public.publications
  ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'orcid'
    CHECK (origin IN ('orcid', 'manual'));

-- Update index to support filtering by origin
CREATE INDEX IF NOT EXISTS publications_origin_idx
  ON public.publications (researcher_id, origin);

-- Replace the blanket DELETE policy with origin-aware rules.
-- Client-side code may only delete manual entries.
-- Server-side API routes use the service role to delete orcid entries.
DROP POLICY IF EXISTS "publications_delete_own" ON public.publications;

CREATE POLICY "publications_delete_manual_own" ON public.publications
  FOR DELETE USING (
    researcher_id IN (
      SELECT id FROM public.researchers WHERE user_id = auth.uid()
    )
    AND origin = 'manual'
  );
