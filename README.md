# PromptToInvoice

Multi-tenant, cloud-based invoicing SaaS platform for freelancers, consultants, agencies, and small service businesses in the US and Europe.

## Architecture
- **Web (`apps/web`)**: Next.js 15 App Router (native Turbopack), React 19, TypeScript strict, Tailwind CSS v4, Radix UI / shadcn primitives, Zustand, Framer Motion.
- **Worker (`apps/worker`)**: Durable background worker (BullMQ + Redis + PostgreSQL outbox poller).
- **Database (`packages/db`)**: PostgreSQL 18.7 via Prisma ORM, forward-only SQL migrations, financial `CHECK` constraints, and partial unique invoice numbering indexes.
- **Domain (`packages/domain`)**: Deterministic `Decimal.js` financial calculation engine (`Calculation Policy v1.0.0`), deny-by-default RBAC permissions, and typed API error envelopes.
- **UI (`packages/ui`)**: Shared accessible primitives with an isolated Vite component workbench (`pnpm storybook` / `pnpm build:storybook`).
- **Docs (`docs/`)**: Master PRD (`docs/PRD.md`), architecture, permissions matrix, calculation policy, ADRs, API standards, and implementation status tracker (`docs/implementation-status.md`).

## Environment Setup
1. Copy `.env.example` to `.env` and populate your database and provider credentials.
   - Development: external PostgreSQL URL (`DATABASE_URL` & `DIRECT_DATABASE_URL`).
   - Production (Docker network): inject internal PostgreSQL URL via environment variables.
   - Never commit `.env` or expose secrets via `NEXT_PUBLIC_*`.

## Commands
```bash
pnpm install                  # Install workspace dependencies
pnpm db:generate              # Generate Prisma Client
pnpm db:migrate:deploy        # Apply forward-only SQL migrations
pnpm db:seed                  # Idempotently seed plans, staff roles, templates, flags
pnpm dev                      # Start Next.js web app (Turbopack)
pnpm dev:worker               # Start background worker
pnpm storybook                # Launch isolated Vite UI workbench on :6006
pnpm build                    # Build all packages, worker, and Next.js web app
pnpm build:storybook          # Build isolated Vite UI workbench
pnpm typecheck                # Strict TypeScript check across all workspaces
pnpm lint                     # ESLint across web app
pnpm test                     # Run Vitest unit tests (including FIN-01/FIN-02)
pnpm test:integration         # Run live PostgreSQL CRUD & constraint integration tests
```
