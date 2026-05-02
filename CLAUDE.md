# GrantFlow — AI-Native Research Operating System

## What This Is
GrantFlow helps university PIs (Principal Investigators) write grant proposals faster by grounding every AI draft in their real research record (ORCID, Google Scholar) and mapping RFP requirements to their capabilities via a searchable Grant Index.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, RSC) |
| Database / Auth | Supabase (PostgreSQL + pgvector + RLS) |
| AI | Claude (`claude-opus-4-7`) via Vercel AI SDK (`@ai-sdk/anthropic`) |
| Embeddings | Voyage AI (`voyage-3`) via REST API |
| Styling | Tailwind v4 + Shadcn/UI (Radix primitives) |
| PDF Export | `@react-pdf/renderer` (server-side) |
| Math/LaTeX | KaTeX (`react-katex`) |
| Validation | Zod |
| Language | TypeScript (strict mode, no `any`) |

---

## Architecture Rules

### Context-First RAG
Every AI generation call MUST pass a retrieved context bundle — never call Gemini with only a bare user prompt. The pipeline is:
1. Embed the RFP section (pgvector)
2. Retrieve top-k faculty capability chunks from `grant_index`
3. Construct prompt with context → Gemini

### Row Level Security (RLS)
- **All** Supabase tables that touch researcher data MUST have RLS enabled.
- Use `lib/supabase/server.ts` (cookie-based server client) for server components and API routes.
- Use `lib/supabase/client.ts` (browser client) only in client components.
- Never bypass RLS with the service role key in product code — only in migrations and seed scripts.

### Folder Responsibilities

```
app/             Next.js pages and API routes (thin — no business logic)
components/      React UI only — no direct DB or AI calls
  ui/            Shadcn/Radix primitives
  layout/        Shell, sidebar, topbar
  grants/        Grant-specific UI (editor, index viewer)
  profile/       ORCID / Scholar profile UI
  editor/        LaTeX-aware rich text components
services/        All side-effectful backend logic
  ai/            Gemini prompt construction, streaming, embeddings
  scraping/      ORCID + Google Scholar ingestion
  rag/           Chunking, embedding, retrieval pipeline
  pdf/           PDF compilation and export
lib/             Pure utilities — no I/O
  supabase/      Supabase client factories (client.ts, server.ts, middleware.ts)
  types/         Shared TypeScript interfaces and Zod schemas
  validations/   Zod schema definitions
hooks/           Custom React hooks (client-side only)
```

---

## Coding Standards

- **Strict TypeScript**: `strict: true` in tsconfig. No `any`. No `@ts-ignore` without a comment explaining why.
- **No implicit `any` from untyped libraries**: always declare or import types.
- **Server vs Client**: default to Server Components. Add `"use client"` only when you need browser APIs or React state/effects.
- **No comments describing what code does**: names should be self-explanatory. Only add comments for non-obvious WHY (workaround, invariant, external constraint).
- **No premature abstraction**: copy-paste twice before extracting a helper.
- **AI calls are async streams**: always use `streamText` from the Vercel AI SDK; never `generateText` for user-facing generation.
- **Environment variables**: all secrets live in `.env.local`. Never commit `.env.local`. Access via `process.env.VAR_NAME` with a startup assertion (throw if missing).
- **Errors**: surface errors to the user with typed `AppError` objects — never expose raw stack traces.

---

## UI/UX Principles

- **High-density academic aesthetic** — inspired by Overleaf and Bloomberg Terminal. No rounded-3xl cards, no gradient hero sections, no marketing fluff.
- Dark background (`#0a0a0a`) with a monospace/sans hybrid type scale.
- Data tables over cards. Inline editing over modals where possible.
- Every loading state should show a skeleton, not a spinner.
- LaTeX formulas render inline via KaTeX — never as images.

---

## Key Data Models (source of truth: Supabase migrations)

```
researchers      id, user_id (fk auth.users), orcid_id, scholar_url, ...
publications     id, researcher_id, title, abstract, year, venue, doi, embedding vector(1536)
grants           id, researcher_id, rfp_id, title, status, content jsonb
rfps             id, title, agency, deadline, raw_text, sections jsonb
grant_index      id, rfp_id, researcher_id, capability_chunk text, embedding vector(1536), score
```

---

## Environment Variables Required

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=       # server/migrations only
ANTHROPIC_API_KEY=               # Claude via Vercel AI SDK
VOYAGE_API_KEY=                  # Voyage AI embeddings
```

---

## Commands

```bash
npm run dev          # dev server
npm run build        # production build
npm run lint         # ESLint
```
