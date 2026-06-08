-- Add research profile fields to researchers table
alter table public.researchers
  add column if not exists research_directorate text,
  add column if not exists research_persona     text;
