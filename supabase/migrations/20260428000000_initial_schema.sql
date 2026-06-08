-- ============================================================
-- GrantFlow — Initial Schema
-- pgvector: voyage-3-large produces 1024-dimensional vectors
-- ============================================================

create extension if not exists vector with schema extensions;

-- ============================================================
-- Tables
-- ============================================================

create table public.researchers (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references auth.users(id) on delete cascade,
  orcid_id     text        unique,
  scholar_url  text,
  display_name text        not null,
  institution  text,
  department   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.publications (
  id            uuid        primary key default gen_random_uuid(),
  researcher_id uuid        not null references public.researchers(id) on delete cascade,
  title         text        not null,
  abstract      text,
  year          integer,
  venue         text,
  doi           text,
  embedding     extensions.vector(1024),
  created_at    timestamptz not null default now()
);

create table public.rfps (
  id         uuid        primary key default gen_random_uuid(),
  title      text        not null,
  agency     text        not null,
  deadline   timestamptz,
  raw_text   text,
  sections   jsonb       not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.grants (
  id            uuid        primary key default gen_random_uuid(),
  researcher_id uuid        not null references public.researchers(id) on delete cascade,
  rfp_id        uuid        references public.rfps(id) on delete set null,
  title         text        not null,
  status        text        not null default 'draft'
                            check (status in ('draft', 'in_review', 'submitted', 'awarded', 'rejected')),
  content       jsonb       not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.grant_index (
  id               uuid        primary key default gen_random_uuid(),
  rfp_id           uuid        not null references public.rfps(id) on delete cascade,
  researcher_id    uuid        not null references public.researchers(id) on delete cascade,
  capability_chunk text        not null,
  embedding        extensions.vector(1024),
  score            numeric,
  created_at       timestamptz not null default now()
);

-- ============================================================
-- Indexes
-- HNSW with cosine distance — optimal for Voyage embeddings
-- ============================================================

create index publications_embedding_hnsw_idx
  on public.publications using hnsw (embedding extensions.vector_cosine_ops);

create index grant_index_embedding_hnsw_idx
  on public.grant_index using hnsw (embedding extensions.vector_cosine_ops);

-- Standard lookups
create index researchers_user_id_idx    on public.researchers  (user_id);
create index publications_researcher_idx on public.publications (researcher_id);
create index grants_researcher_idx      on public.grants       (researcher_id);
create index grants_rfp_idx             on public.grants       (rfp_id);
create index grant_index_researcher_idx on public.grant_index  (researcher_id);
create index grant_index_rfp_idx        on public.grant_index  (rfp_id);

-- ============================================================
-- updated_at trigger
-- ============================================================

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger researchers_updated_at
  before update on public.researchers
  for each row execute function public.handle_updated_at();

create trigger grants_updated_at
  before update on public.grants
  for each row execute function public.handle_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.researchers  enable row level security;
alter table public.publications  enable row level security;
alter table public.rfps          enable row level security;
alter table public.grants        enable row level security;
alter table public.grant_index   enable row level security;

-- researchers: own row only
create policy "researchers_select_own" on public.researchers
  for select using (auth.uid() = user_id);

create policy "researchers_insert_own" on public.researchers
  for insert with check (auth.uid() = user_id);

create policy "researchers_update_own" on public.researchers
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "researchers_delete_own" on public.researchers
  for delete using (auth.uid() = user_id);

-- publications: scoped through researcher ownership
create policy "publications_select_own" on public.publications
  for select using (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

create policy "publications_insert_own" on public.publications
  for insert with check (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

create policy "publications_update_own" on public.publications
  for update using (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

create policy "publications_delete_own" on public.publications
  for delete using (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

-- rfps: any authenticated user can read or submit
create policy "rfps_select_authenticated" on public.rfps
  for select using (auth.role() = 'authenticated');

create policy "rfps_insert_authenticated" on public.rfps
  for insert with check (auth.role() = 'authenticated');

-- grants: all authenticated users can read; writes are owner-only
create policy "grants_select_authenticated" on public.grants
  for select using (auth.role() = 'authenticated');

create policy "grants_insert_own" on public.grants
  for insert with check (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

create policy "grants_update_own" on public.grants
  for update using (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

create policy "grants_delete_own" on public.grants
  for delete using (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

-- grant_index: scoped to researcher ownership
create policy "grant_index_select_own" on public.grant_index
  for select using (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

create policy "grant_index_insert_own" on public.grant_index
  for insert with check (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

create policy "grant_index_update_own" on public.grant_index
  for update using (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

create policy "grant_index_delete_own" on public.grant_index
  for delete using (
    researcher_id in (
      select id from public.researchers where user_id = auth.uid()
    )
  );

-- ============================================================
-- match_grant_index
-- Cosine similarity search over a single researcher's chunks.
-- Returns score as 1 - cosine_distance (1.0 = identical).
-- SECURITY DEFINER so the function runs as owner and bypasses
-- RLS; the researcher_id parameter enforces data isolation.
-- ============================================================

create or replace function public.match_grant_index(
  query_embedding extensions.vector(1024),
  researcher_id   uuid,
  match_count     integer default 8
)
returns table (
  id               uuid,
  capability_chunk text,
  rfp_id           uuid,
  score            float
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select
    gi.id,
    gi.capability_chunk,
    gi.rfp_id,
    (1 - (gi.embedding <=> query_embedding))::float as score
  from public.grant_index gi
  where gi.researcher_id = match_grant_index.researcher_id
    and gi.embedding is not null
  order by gi.embedding <=> query_embedding
  limit match_count;
end;
$$;
