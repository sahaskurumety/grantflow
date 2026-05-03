-- Researcher DNA: per-chunk visibility control and source attribution
-- is_active lets researchers de-index specific capability chunks without
-- deleting them. source_title surfaces the originating publication in the UI.

ALTER TABLE public.grant_index
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.grant_index
  ADD COLUMN IF NOT EXISTS source_title text;

CREATE INDEX IF NOT EXISTS grant_index_is_active_idx
  ON public.grant_index (researcher_id, is_active);

-- Rebuild match_grant_index to honour is_active = true.
-- Only active chunks are returned for RAG context during drafting.
CREATE OR REPLACE FUNCTION public.match_grant_index(
  query_embedding extensions.vector(1024),
  researcher_id   uuid,
  match_count     integer default 8
)
RETURNS TABLE (
  id               uuid,
  capability_chunk text,
  rfp_id           uuid,
  score            float
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    gi.id,
    gi.capability_chunk,
    gi.rfp_id,
    (1 - (gi.embedding <=> query_embedding))::float AS score
  FROM public.grant_index gi
  WHERE gi.researcher_id = match_grant_index.researcher_id
    AND gi.embedding IS NOT NULL
    AND gi.is_active = true
  ORDER BY gi.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
