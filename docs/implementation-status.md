# PromptToInvoice — Implementation Status Tracker

Last Updated: 2026-12-04 | Completed: **Phase 0, Phase 1, Phase 2, Phase 3** | Next: **Phase 4 (Business Profiles, Clients, Catalog & Tax Configuration)**

Status Legend: `NOT_STARTED` | `IN_PROGRESS` | `IMPLEMENTED_UNVERIFIED` | `VERIFIED` | `BLOCKED` | `DEFERRED_APPROVED`

## Phase Overview

| Phase | Scope | Status | Verification Evidence |
|---|---|---|---|
| **Phase 0** | Discovery, Architecture, ADRs, Permissions, Calculation Policy | `VERIFIED` | `docs/{PRD,architecture,permissions,calculation-policy,decisions,api,implementation-status}.md` |
| **Phase 1** | Monorepo, Live PostgreSQL/Prisma, Base Web App, Vite UI Workbench, Worker | `VERIFIED` | Commit `36ff187`; 57 live PostgreSQL tables, idempotent seed 2x, 9/9 unit + 3/3 integration tests |
| **Phase 2** | Authentication, Tenancy, Onboarding, RBAC, 2FA, Platform Admin Foundations | `VERIFIED` | Commit `ec8ed8d`; migration `20261204000002_phase2_auth_mfa`, 14/14 unit + 4/4 integration tests, E2E browser flow verified |
| **Phase 3** | Public Marketing Site, Live DB Pricing, Contact API, Help, Legal, SEO, Admin Shell | `VERIFIED` | All 23 routes built, 14/14 unit tests, Vite UI workbench built, desktop (1440×900) & mobile (390×844) browser checks passed with 0 console errors, live `POST /api/v1/contact` 201 verified, `/robots.txt` & `/sitemap.xml` verified |
| **Phase 4** | Business Profiles, Clients, Catalog, Taxes | `IN_PROGRESS` | Starting next |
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
| 1 | `PHASE1-DB` | `C-12` | P0 | `VERIFIED` | `packages/db` | `20261204000001_initial_schema` | 57 tables, 2x seed, 3/3 integration | Live DB password rotation flagged for prod launch |
| 1 | `FR-031` | `C-01` | P0 | `VERIFIED` | `packages/domain/src/financial/calculator.ts` | — | `FIN-01`, `FIN-02`, largest-remainder (6/6) | Half-up policy v1.0.0 provisional |
| 2 | `FR-002`, `FR-003`, `FR-010`, `FR-012` | `C-02`, `C-10`, `C-12` | P0 | `VERIFIED` | `/api/v1/auth/*`, `/api/v1/workspaces/*`, `/admin-login`, `/admin` | `20261204000002_phase2_auth_mfa` | `auth.test.ts` (5/5), `phase2-auth-tenancy.integration.test.ts`, E2E browser | Resend & Google OAuth `BLOCKED` on missing creds |
| 3 | `FR-001`, `UX-01` | `C-01`–`C-12` | P0 | `VERIFIED` | `/`, `/features`, `/how-it-works`, `/pricing`, `/use-cases/[slug]`, `/about`, `/contact`, `/help`, `/privacy`, `/terms`, `/cookies`, `/security`, `/robots.txt`, `/sitemap.xml` | — | 23 routes built, 0 console errors, live `/api/v1/contact` 201, interactive EU/US preview verified at 1440px & 390px | Legal pages labeled Draft v1.0.0 pending counsel signoff |

## Provider Verification Status
- **Live PostgreSQL 18.7**: `LIVE VERIFIED` (57 tables, 2 forward-only migrations).
- **Resend / Google OAuth / Docker CLI**: `BLOCKED` (credentials/CLI not provisioned on local host).
- **AI / Stripe / S3**: `NOT_STARTED` (Phases 6, 7, 9).
