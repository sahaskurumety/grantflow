-- Capability chunks from publications are not RFP-specific;
-- allow rfp_id to be null so the grant_index can store general researcher capabilities.
alter table public.grant_index
  alter column rfp_id drop not null;
