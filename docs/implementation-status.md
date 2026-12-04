# PromptToInvoice — Implementation Status Tracker

Last Updated: 2026-12-04 | Completed: **Phase 0, Phase 1, Phase 2** | Next: **Phase 3 (Public Website & Design System)**

Status Legend: `NOT_STARTED` | `IN_PROGRESS` | `IMPLEMENTED_UNVERIFIED` | `VERIFIED` | `BLOCKED` | `DEFERRED_APPROVED`

## Phase Overview

| Phase | Scope | Status | Verification Evidence |
|---|---|---|---|
| **Phase 0** | Discovery, Architecture, ADRs, Permissions, Calculation Policy | `VERIFIED` | `docs/{PRD,architecture,permissions,calculation-policy,decisions,api,implementation-status}.md` |
| **Phase 1** | Monorepo, Live PostgreSQL/Prisma, Base Web App, Vite UI Workbench, Worker | `VERIFIED` | Commit `36ff187`; 57 live PostgreSQL tables, idempotent seed 2x, 9/9 unit + 3/3 integration tests, desktop/mobile browser verified |
| **Phase 2** | Authentication, Tenancy, Onboarding, RBAC, 2FA, Platform Admin Foundations | `VERIFIED` | Migration `20261204000002_phase2_auth_mfa`, 14/14 unit tests, 4/4 live DB integration tests, full E2E browser flow (register -> verify -> login -> onboarding -> dashboard -> Starter seat 429 block -> 2FA setup & sessions -> `/admin` staff separation -> mobile drawer -> logout); Google OAuth & Resend email dispatch cleanly gated (`BLOCKED` on missing credentials) |
| **Phase 3** | Public Marketing Site & Responsive App Shell | `NOT_STARTED` | Next autonomous phase |
| **Phase 4** | Business Profiles, Clients, Catalog, Taxes | `NOT_STARTED` | Depends on Phase 3 |
| **Phase 5** | Manual Invoice Engine & Immutable Issuance | `NOT_STARTED` | Depends on Phase 4 |
| **Phase 6** | Conversational AI Draft Generation | `NOT_STARTED` | Requires AI provider API key |
| **Phase 7** | PDF Rendering, Email Delivery, Secure Portal | `NOT_STARTED` | Requires S3 + Resend creds for live delivery |
| **Phase 8** | Manual Payments, Receivables & Dashboard | `NOT_STARTED` | Depends on Phase 5 |
| **Phase 9** | Stripe Subscription Billing & Entitlements | `NOT_STARTED` | Requires Stripe test credentials |
| **Phase 10** | Platform Admin Console & Privacy Workflow | `NOT_STARTED` | Depends on Phase 2–9 |
| **Phase 11** | P0 Launch Hardening | `NOT_STARTED` | Depends on Phase 10 |
| **Phase 12** | Commercial P1 (Teams, Multi-Profile, Reminders, Support) | `NOT_STARTED` | Post-P0 or Business launch gate |
| **Phase 13** | P2 Integrations & Scale | `NOT_STARTED` | Post-P1 |

## Requirement & Test Matrix

| Phase | FR ID | Client ID | Priority | Status | Code / Route | Migration | Tests / Evidence | Blocker / Decision |
|---|---|---|---|---|---|---|---|---|
| 0 | `PHASE0-DOCS` | — | P0 | `VERIFIED` | `docs/*` | — | 7 governance docs | Section 25 client decisions remain launch gates |
| 1 | `PHASE1-DB` | `C-12` | P0 | `VERIFIED` | `packages/db` | `20261204000001_initial_schema` | 57 tables, 2x seed, `database.integration.test.ts` (3/3) | Live DB password rotation flagged for prod launch |
| 1 | `FR-031` | `C-01` | P0 | `VERIFIED` | `packages/domain/src/financial/calculator.ts` | — | `FIN-01`, `FIN-02`, largest-remainder (6/6) | Half-up policy v1.0.0 provisional |
| 2 | `FR-002` | `C-02` | P0 | `VERIFIED` | `/api/v1/auth/*`, `/(auth)/*` | `20261204000002_phase2_auth_mfa` | `auth.test.ts` (5/5), E2E browser flow | External email (Resend) & Google OAuth `BLOCKED` on missing credentials |
| 2 | `FR-003` | `C-02`, `C-04` | P0 | `VERIFIED` | `/onboarding`, `POST /api/v1/onboarding` | `20261204000001_initial_schema` | Idempotent workspace + primary profile + Starter plan + sequence | Step 1→2 auto-fill bug caught in browser & fixed |
| 2 | `FR-010` | `C-02`, `C-12` | P0 | `VERIFIED` | `/select-workspace`, `/api/v1/workspaces/*`, `WorkspaceShell` | `20261204000001_initial_schema` | `phase2-auth-tenancy.integration.test.ts` (`TEN-01`), browser switch/archive | — |
| 2 | `FR-012` | `C-10` | P1/Found. | `VERIFIED` | `/w/[id]/team`, `/invite/[token]`, `/api/v1/workspaces/[id]/members/*` | `20261204000001_initial_schema` | Starter `team.seats_max` returned `429 QUOTA_EXCEEDED`, role rank & last-owner protected | Full Business tier sale gated on Phase 12 |
| 2 | `ADMIN-FOUND` | `C-12` | P0 | `VERIFIED` | `/admin-login`, `/admin`, `/admin/[module]`, `/api/v1/admin/overview` | `20261204000001_initial_schema` | Workspace `OWNER` denied `/admin` in real browser; 6 staff roles strictly separated | — |

## Provider Verification Status
- **Live PostgreSQL 18.7**: `LIVE VERIFIED` (57 tables, 2 forward-only migrations applied, transactional CRUD & constraints verified).
- **Resend (Email)**: `BLOCKED` (missing `RESEND_API_KEY`; dev-only single-use preview links gated to `NODE_ENV !== "production"`).
- **Google OAuth**: `BLOCKED` (missing `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`; route fails closed with `503` and truthful UI banner).
- **Docker CLI**: `BLOCKED` locally (not installed on host; `Dockerfile.web`, `Dockerfile.worker`, `docker-compose.yml` authored).
- **AI / Stripe / S3**: `NOT_STARTED` (Phases 6, 7, 9).
