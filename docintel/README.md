# DocIntel — AI-Powered Document Intelligence Platform

Upload PDFs/DOCX, get instant AI summaries, and ask questions with retrieval-augmented
(RAG) answers that cite the exact source passage — built with Next.js, Node/Express,
PostgreSQL + pgvector, and OpenAI.

## What's implemented

- **Auth**: register (auto-creates first workspace), login, refresh tokens, forgot/reset/change password, argon2 hashing
- **RBAC**: workspace roles (OWNER/ADMIN/MEMBER/VIEWER) + a platform-wide `PLATFORM_ADMIN` role for cross-workspace administration
- **Workspaces/teams**: multi-workspace support, invitations by email, member role management
- **Document upload**: PDF/DOCX via drag-and-drop, with live status polling (PENDING → PROCESSING → READY/FAILED)
- **Document processing pipeline**: text extraction (pdf-parse/mammoth) → chunking → OpenAI embeddings → pgvector storage → OpenAI summary
- **RAG chat**: streaming (SSE) chat interface; every answer cites `[1]`, `[2]`-style source chips that link to a highlighted source panel showing the exact passage and document
- **Document history**: per-document chunk viewer, reprocess-on-failure
- **Admin dashboard**: platform-wide workspace/user list, user activation, cross-workspace usage analytics
- **Usage analytics**: per-workspace usage-by-type, daily trend, token/cost estimates, both for workspace admins and platform admins
- **API rate limiting**: per-IP limits on the interactive API, a separate per-API-key rate limit (60 req/min) on a public `/api/v1` surface for programmatic access, and persisted per-workspace **monthly quotas** (documents/chat messages) enforced independent of request bursts

## Project structure

```
docintel/
├── backend/     Express + Prisma API (PostgreSQL + pgvector)
└── frontend/    Next.js (App Router) + Tailwind
```

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ **with the pgvector extension** (this is not optional — the RAG search depends on it)
- An OpenAI API key

## 1. Database setup

pgvector must be installed alongside Postgres. Easiest path is Docker with a
pgvector-enabled image:

```bash
docker run --name docintel-postgres -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=docintel -p 5432:5432 -d ankane/pgvector:latest
```

(If you're running Postgres locally instead of Docker: install the `pgvector`
extension for your OS/version — e.g. on Ubuntu, `apt install postgresql-16-pgvector`
for PG16 — then the migration below enables it with `CREATE EXTENSION vector`.)

## 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:
- `DATABASE_URL` — point at your Postgres instance
- `OPENAI_API_KEY` — required for embeddings, summaries, and chat

```bash
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

The API starts on `http://localhost:5000`. Health check: `GET /api/health`.

> **Note on this deliverable:** the Prisma schema (including the `vector(1536)`
> column and its `ivfflat` cosine index) was hand-translated to raw SQL and
> executed against a real Postgres + pgvector instance during development to
> verify it — because this sandbox's network allowlist blocks
> `binaries.prisma.sh`, where Prisma's own query-engine binaries are hosted,
> so `prisma generate`/`migrate` couldn't run live here. That verification is
> how a real bug was caught and fixed: the `documentIds`-scoped similarity
> query originally cast to `::text[]` against a `uuid` column, which Postgres
> rejects — it's now `::uuid[]`. Run the three commands above in your own
> environment as the first thing you do; they should work normally there.

### Seeded accounts

| Role | Email | Password |
|---|---|---|
| Platform Admin | admin@docintel.com | Admin@123 |
| Workspace Owner (Acme Corp) | demo@acme.com | Demo@1234 |
| Workspace Member (Acme Corp) | analyst@acme.com | Analyst@1234 |

No documents are seeded — processing requires a live `OPENAI_API_KEY`. Log in
and upload a PDF/DOCX through the UI to see the full pipeline run.

## 3. Frontend setup

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

Edit `.env.local` if your backend isn't on the default port:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

The app starts on `http://localhost:3000`. Already verified: `npm run build`
completes with zero errors across all 20 routes.

## 4. Email (optional for local dev)

Leave `SMTP_*` unset in `backend/.env` and invitation/password-reset emails
will log to the backend console instead of sending — useful for local dev.

## How the RAG pipeline works

1. **Upload** → file saved to disk, `Document` row created with `status: PENDING`, upload request returns immediately
2. **Processing** (async, fire-and-forget from the request) → extract text → split into ~500-token overlapping chunks → embed each chunk with `text-embedding-3-small` → store vectors in `document_chunks.embedding` (pgvector) → generate a summary with GPT → mark `READY`
3. **Chat** → question is embedded → pgvector cosine search (`<=>` operator) returns the top-K most similar chunks, scoped to the conversation's pinned documents (or the whole workspace) → chunks are numbered and injected into the system prompt → GPT is asked to cite sources inline as `[1]`, `[2]` → response streams token-by-token over SSE → citations render as clickable chips linking to a source panel

## Rate limiting & quotas — two independent layers

1. **Per-IP burst limiting** (`express-rate-limit`): global cap on the interactive API, a tighter cap on auth endpoints, and a tighter cap on the chat-message endpoint specifically (most expensive route — triggers an embedding call + an LLM call per request)
2. **Per-workspace monthly quotas** (`middleware/quota.js`, backed by the `UsageEvent` table): persisted, survive restarts, and are what you'd actually bill against — configurable per workspace (`monthlyDocumentQuota`, `monthlyChatMessageQuota`)
3. **Per-API-key limiting** on the separate `/api/v1` public surface (60 req/min per key, not per IP), for programmatic/integration access

## What to review/extend before production

- Add automated tests, especially for the chunking edge cases and the RAG retrieval ranking
- Move document processing off the request process onto a real job queue (BullMQ/Redis) — the current fire-and-forget approach works but doesn't survive a server restart mid-processing
- Swap local disk storage (`UPLOAD_DIR`) for S3/GCS in production
- Add streaming token-usage accounting from OpenAI directly rather than the character-based estimate currently used for streamed responses (the SDK doesn't return `usage` on every streaming chunk in all versions)
- Wire up a real transactional email provider for invitations/password resets
- Consider a proper map-reduce summarization strategy for documents that exceed the current single-pass truncation limit (~100k characters)
