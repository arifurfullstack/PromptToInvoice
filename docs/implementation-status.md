# PromptToInvoice — Implementation Status Tracker

Last Updated: 2026-12-04 | Completed: **Phase 0 & Phase 1** | Next: **Phase 2 (Auth & Multi-Tenant Foundation)**

Status Legend: `NOT_STARTED` | `IN_PROGRESS` | `IMPLEMENTED_UNVERIFIED` | `VERIFIED` | `BLOCKED`

## Phase Overview

| Phase | Scope | Status | Verification Evidence |
|---|---|---|---|
| **Phase 0** | Discovery, Architecture, ADRs, Permissions, Calculation Policy | `VERIFIED` | `docs/{PRD,architecture,permissions,calculation-policy,decisions,api,implementation-status}.md` authored and aligned |
| **Phase 1** | Monorepo, Live PostgreSQL/Prisma, Base Web App, Vite UI Workbench, Worker | `VERIFIED` | 57 live PostgreSQL tables deployed, idempotent seed verified 2x, 9/9 unit tests + 3/3 live DB integration tests passed, Next.js + Vite builds passed, desktop/mobile browser checks verified |
| **Phase 2** | Auth, Tenancy, Onboarding, RBAC | `NOT_STARTED` | Ready to begin |
| **Phase 3** | Public Marketing Site & Responsive App Shell | `NOT_STARTED` | Depends on Phase 2 |
| **Phase 4** | Business Profiles, Clients, Catalog, Taxes | `NOT_STARTED` | Depends on Phase 2 |
| **Phase 5** | Manual Invoice Engine & Immutable Issuance | `NOT_STARTED` | Depends on Phase 4 |
| **Phase 6** | Conversational AI Draft Generation | `NOT_STARTED` | Requires AI provider API key |
| **Phase 7** | PDF Rendering, Email Delivery, Secure Portal | `NOT_STARTED` | Requires S3 + Email creds for live delivery |
| **Phase 8** | Manual Payments, Receivables & Dashboard | `NOT_STARTED` | Depends on Phase 5 |
| **Phase 9** | Stripe Subscription Billing & Entitlements | `NOT_STARTED` | Requires Stripe test credentials |
| **Phase 10** | Platform Admin Console & Privacy Workflow | `NOT_STARTED` | Depends on Phase 2–9 |
| **Phase 11** | P0 Launch Hardening | `NOT_STARTED` | Depends on Phase 10 |
| **Phase 12** | Commercial P1 (Teams, Multi-Profile, Reminders, Support) | `NOT_STARTED` | Post-P0 or Business launch gate |
| **Phase 13** | P2 Integrations & Scale | `NOT_STARTED` | Post-P1 |

## Requirement & Test Matrix

| ID | Area | Status | Evidence / Blocker |
|---|---|---|---|
| `PHASE0-DOCS` | PRD, Architecture, Permissions, Calculation Policy, ADRs, API | `VERIFIED` | All 7 docs in `docs/` |
| `PHASE1-DB` | Live PostgreSQL 18.7 connectivity, Prisma schema, migrations, seed | `VERIFIED` | `20261204000001_initial_schema` applied (57 tables + CHECK constraints + partial unique indexes); `pnpm db:seed` idempotent 2x; `pnpm test:integration` 3/3 passed |
| `PHASE1-MONOREPO` | pnpm monorepo, Next.js web, Vite UI workbench, Worker, CI | `VERIFIED` | `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm build:storybook` all exit 0 |
| `FR-031` | Deterministic financial engine (core calculator) | `VERIFIED` | `packages/domain/src/financial/calculator.ts` |
| `FIN-01` / `FIN-02` | Golden financial calculation tests | `VERIFIED` | `packages/domain/src/financial/calculator.test.ts` (6/6 passed) |
| `FR-080`–`FR-082` | Versioned plan catalog schema, seed, and `/api/v1/plans` | `IN_PROGRESS` | Live DB catalog + `/api/v1/plans` verified; Stripe billing flow in Phase 9 |
| `FR-001`–`FR-003` | Marketing, Auth, Onboarding | `NOT_STARTED` | Phase 2–3 |
| `FR-010`–`FR-021` | Workspaces, Profiles, Clients, Catalog | `NOT_STARTED` | Phase 2 & Phase 4 |
| `FR-030`, `FR-032`–`FR-035` | Invoice editor, issuance, PDF, email | `NOT_STARTED` | Phase 5 & Phase 7 |
| `FR-040`–`FR-041` | AI workspace & contract | `NOT_STARTED` | Phase 6 |
| `FR-050`–`FR-071` | Taxes, credit notes, payments, dashboard, reports | `NOT_STARTED` | Phase 4, 5, 8 |
| `FR-090`–`FR-092` | Notifications, reminders, support | `NOT_STARTED` | Phase 8 & Phase 12 |

## Known Environment Notes / Deferred Items
- **Docker CLI**: Not installed on this local machine; `docker-compose.yml`, `Dockerfile.web`, and `Dockerfile.worker` are authored to production standards, while container build/runtime execution is deferred to a Docker-enabled host.
- **External Provider Keys**: Stripe, OpenAI/Gemini, Resend, and S3 credentials are not yet provided (not required for Phase 0/1; required for Phases 6, 7, and 9).
