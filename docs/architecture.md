# PromptToInvoice — System Architecture

Version: 1.0 | Phase 0 Baseline

## 1. Architectural Style
PromptToInvoice is implemented as a **modular monolith** in a `pnpm` monorepo. Web and worker processes run independently while sharing a single versioned domain and database layer (`packages/domain`, `packages/db`).

```mermaid
flowchart TD
    Browser[Browser: Public / Workspace / Admin / Client Portal] --> Web[apps/web - Next.js App Router]
    Web --> Auth[Auth & Deny-by-Default RBAC]
    Web --> Domain[packages/domain - Deterministic Services]
    Domain --> DB[(PostgreSQL 18.7 via Prisma)]
    Domain --> Outbox[(outbox_events table)]
    Outbox --> Worker[apps/worker - BullMQ / Outbox Poller]
    Worker --> DB
    Worker --> Redis[(Redis)]
    Worker --> Storage[S3-Compatible Private Object Storage]
    Worker --> Email[Email Provider Adapter]
    Web --> AI[AI Provider Adapter - Drafts Only]
    Web --> Stripe[Stripe Billing Adapter]
```

## 2. Monorepo Layout
- `apps/web`: Next.js App Router (Turbopack), React, TypeScript strict, Tailwind CSS, Zustand, Framer Motion. Hosts SSR marketing pages, authenticated workspace app (`/w/[workspaceId]`), separate platform admin console (`/admin`), public client portal (`/i/[token]`), and `/api/v1` route handlers.
- `apps/worker`: Durable background worker for PDF rendering, transactional email dispatch, reminder execution, async exports, and webhook processing. Uses Redis + BullMQ with a PostgreSQL transactional outbox poller for crash-safe delivery.
- `packages/db`: Prisma ORM schema, forward-only SQL migrations, connection-pooled client (`pg` + `@prisma/adapter-pg`), transaction helper, and idempotent system seed.
- `packages/domain`: Pure business rules, `Decimal.js` deterministic financial calculation engine, RBAC permission evaluators, typed error envelope, Zod DTO schemas, and provider interfaces.
- `packages/ui`: Shared accessible UI primitives (Radix UI + Tailwind CSS + Lucide) with Vite-powered Storybook for isolated component development and visual review.
- `packages/config`: Startup environment validation (Zod), shared constants, and strict TypeScript/ESLint presets.
- `packages/email`: Email provider interface and React Email templates.
- `packages/pdf`: `@react-pdf/renderer` document generator interface and templates.
- `packages/testing`: Shared test utilities and deterministic golden financial fixtures.

## 3. Multi-Tenant Isolation
- **Workspace boundary**: Every tenant-scoped record carries `workspace_id` and is indexed by `workspace_id`.
- **Service-layer enforcement**: Every read, write, export, download, and background job validates authenticated identity, active membership, role/profile scope, and object ownership inside domain services.
- **No client-trusted state**: Client-supplied `workspaceId`, `role`, `totals`, `taxRate`, `entitlements`, or `profileId` are never trusted; all are resolved or recomputed server-side.
- **Scoped 404/403**: Cross-tenant object ID guesses return scoped 404/403 without revealing whether the target exists in another workspace.

## 4. Bundler & Runtime Policy
- **Production web**: Next.js native Turbopack bundler. No secondary SPA.
- **Isolated UI tooling**: Vite is used strictly inside `packages/ui` for Storybook component development.
- **Runtime**: Node.js runtime for all database, PDF, crypto, and webhook handlers (never Edge runtime for Node-only libraries).

## 5. Security & Observability Baselines
- All secrets injected via environment variables; zero `NEXT_PUBLIC_*` secret exposure.
- Structured JSON logging with request correlation IDs and automatic redaction of emails, tokens, passwords, bank details, and provider secrets.
- `noindex, nofollow` metadata on all authenticated, admin, and tokenized client portal routes.
- Health (`/api/health`) and readiness (`/api/ready`) endpoints for container orchestration.
