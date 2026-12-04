# PromptToInvoice — Master Implementation Status & Traceability Matrix

Last Updated: 2026-12-04 | Database: Live PostgreSQL 18.7 (66 tables, 3 forward-only migrations)

Status Legend: `VERIFIED` | `IMPLEMENTED_UNVERIFIED` | `PARTIAL` | `BLOCKED` | `DEFERRED_APPROVED`

## 1. All 14 Phases — Actual Status

| Phase | Scope | Actual Status | Git Checkpoint | Notes / Blockers |
|---|---|---|---|---|
| **Phase 0** | Discovery, Architecture, ADRs, Permissions, Calculation Policy | `VERIFIED` | `36ff187` | Client Section 25 legal/jurisdiction decisions remain launch gates |
| **Phase 1** | Monorepo, Live PostgreSQL 18.7/Prisma, Vite UI Workbench, Worker | `VERIFIED` | `36ff187` | Docker CLI not installed locally |
| **Phase 2** | Auth, Sessions, TOTP 2FA, Onboarding, Multi-Tenant RBAC, Admin Shell | `VERIFIED` | `ec8ed8d` | Resend & Google OAuth `BLOCKED` on missing env credentials |
| **Phase 3** | Public Marketing Site, Live DB Pricing, Contact API, SEO, Legal Drafts | `VERIFIED` | `41903a1` | Desktop & mobile browser verified (0 console errors); legal policies Draft v1.0.0 |
| **Phase 4** | Business Profiles, Clients CRM, Service Catalog, Tax Codes | `VERIFIED` | `323b9b6` | Live PostgreSQL CRUD verified; S3 logo upload `BLOCKED` on missing S3 creds |
| **Phase 5** | Manual Invoice Engine, Draft Editor, Immutable Issuance, Credit Notes | `VERIFIED` | `15252e3` + latest | Live DB integration (`FIN-01`, `FIN-02`, `PAY-01`) + Playwright E2E passed (create, edit, issue `INV-0001`, credit note `CN-0001`) |
| **Phase 6** | Conversational AI Draft Composer (OpenAI / Gemini) | `BLOCKED` | `15252e3` | Server adapter, Zod validation, quota & UI complete; `BLOCKED` on `OPENAI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` |
| **Phase 7** | Binary PDF (`pdf-lib`), Hashed Portal (`/i/[token]`), Email Delivery Queue | `PARTIAL` | latest | Playwright E2E verified real `application/pdf` (`%PDF-`) + `/i/[token]` portal; external email delivery `BLOCKED` on `RESEND_API_KEY` |
| **Phase 8** | Manual Payments, Reversals, Dashboard KPIs, Aging Reports & CSV Export | `VERIFIED` | latest | Live DB integration + Playwright E2E passed (`$400.00` partial payment -> `PARTIALLY_PAID` / `$896.00`, reports, formula-safe CSV) |
| **Phase 9** | Stripe Subscription Billing, Hosted Checkout & HMAC-SHA256 Webhooks | `BLOCKED` | `15252e3` | Adapter, `/checkout/{success,cancel}` & idempotent webhook built; sandbox test `BLOCKED` on `STRIPE_SECRET_KEY` |
| **Phase 10** | Platform Admin Console, Staff RBAC, Feature Flags, User Suspension, Privacy | `PARTIAL` | latest | `/admin/*` & interactive `/api/v1/admin/*` built (workspaces, users, support, sales, flags, privacy); Playwright E2E verified owner `/admin` denial; live staff UAT pending staff seed |
| **Phase 11** | Security Hardening, `pnpm audit`, Runbook & Production Readiness | `PARTIAL` | latest | Next.js `15.5.29` + `sharp >= 0.35.5` (0 critical CVEs; 5 prod advisories), `runbook.md` & `security-audit.md` authored; DB password rotation, Docker host test & legal review pending |
| **Phase 12** | Commercial P1: Support Tickets, Sales CRM, CS Funnel, Payment Reminders | `VERIFIED` (Core) / `BLOCKED` (Email) | latest | Live PostgreSQL migration `20261204000003` + integration + Playwright E2E (support ticket) passed; reminder email dispatch `BLOCKED` on `RESEND_API_KEY` |
| **Phase 13** | P2 Foundations: Quotes + Convert-to-Draft, Recurring Schedules, Hashed API Keys | `VERIFIED` (Core) / `DEFERRED_APPROVED` (Roadmap) | latest | Integration + Playwright E2E passed (`QT-0001` convert-to-draft, `pti_` API key, recurring UI); Stripe Connect, accounting sync & EU e-invoicing truthfully gated |

## 2. Client Requirement Traceability Matrix (`C-01` – `C-15`)

| Client ID | Requirement | Status | Code / Route | Verification |
|---|---|---|---|---|
| `C-01` | Natural-language AI invoice drafts + exact math | `BLOCKED` (AI key) / `VERIFIED` (Math) | `/w/[id]/ai`, `packages/domain/src/financial/calculator.ts` | `FIN-01`, `FIN-02` unit tests pass; AI key required |
| `C-02` | Cloud-based secure user accounts | `VERIFIED` | `/api/v1/auth/*`, `/(auth)/*` | `auth.test.ts` (5/5), Phase 2 E2E browser pass |
| `C-03` | Full invoice lifecycle, PDF & payment tracking | `VERIFIED` | `/w/[id]/invoices/*`, `/pdf`, `/payments` | Integration + Playwright E2E pass (create, edit, issue, `%PDF-`, `/i/[token]`, `$400` payment, `CN-0001`) |
| `C-04` | Reusable business profiles & tax details | `VERIFIED` | `/w/[id]/businesses`, `/settings/taxes` | `phase4-reusable-data.integration.test.ts` + Playwright E2E pass |
| `C-05` | Reusable client CRM | `VERIFIED` | `/w/[id]/clients` | `phase4-reusable-data.integration.test.ts` + Playwright E2E pass |
| `C-06` | Dashboard & billing visibility | `VERIFIED` | `/w/[id]/dashboard`, `/reports` | Live currency-separated DB aggregates + CSV export verified in Playwright E2E |
| `C-07` | USD/EUR currency-safe readiness | `VERIFIED` | Domain engine, Prisma `CHAR(3)`, reports | Zero cross-currency sums; unit, DB & Playwright E2E pass |
| `C-08` | Free Starter (5 invoices/mo, 1 profile) | `VERIFIED` | Seeded `plans`, `issue/route.ts`, `profiles/route.ts` | Transactional quota enforced in API |
| `C-09` | Professional \$15/mo tier | `BLOCKED` | `/pricing`, `/settings/billing`, Stripe webhook | Needs Stripe sandbox/live keys & Price ID mapping |
| `C-10` | Business \$39/mo (profiles, seats, support, reports) | `PARTIAL` | `/team`, `/support`, `/reports`, `/businesses` | Core workspace flows E2E verified; billing checkout `BLOCKED` on Stripe keys |
| `C-11` | Enterprise custom (API, SLA, onboarding) | `VERIFIED` (API) / `PARTIAL` (Contract) | `/settings/api`, `/admin/sales`, `/contact` | Hashed `pti_` API keys E2E verified; SLA/custom integrations per contract |
| `C-12` | Multi-tenant & financial security | `VERIFIED` (Core) / `PARTIAL` (Prod) | `requireWorkspaceAccess`, `staff_members`, `security-audit.md` | `TEN-01` + Playwright `/admin` denial pass; prod DB password rotation required |
| `C-13` | Future payment/banking/accounting integration | `DEFERRED_APPROVED` | Feature flag `p2.stripe_connect`, `/settings/api` | Roadmap item; truthfully gated |
| `C-14` | Smart reminders & cash-flow intelligence | `PARTIAL` | `/w/[id]/reminders`, `reminder_rules` | Live DB test passes; automated email dispatch `BLOCKED` on `RESEND_API_KEY` |
| `C-15` | Geographic/e-invoicing expansion | `DEFERRED_APPROVED` | `docs/decisions.md` | Country compliance matrix required before claims |

## 3. Latest Automated & Browser Verification Results (2026-12-04)

- **Production Build (`pnpm build`)**: PASS — Next.js 15.5.29 + all 7 workspace packages compiled cleanly (0 errors, 25/25 static pages).
- **Typecheck (`pnpm typecheck`)**: PASS — 0 errors across all 9 packages/apps.
- **Lint (`pnpm lint`)**: PASS — 0 errors.
- **Unit Tests (`pnpm test`)**: PASS — 3 files, 14/14 tests passed (`env.test.ts`, `calculator.test.ts`, `auth.test.ts`).
- **Vite UI Workbench (`pnpm build:storybook`)**: PASS — 38 modules built in 427ms.
- **Live PostgreSQL Integration Tests (`pnpm test:integration`)**: PASS — 5 files, 7/7 tests passed against live PostgreSQL 18.7 (71.7s, clean teardown).
- **Playwright Browser E2E (`pnpm test:e2e`)**: PASS — 2/2 suites passed (3.9m) using isolated Playwright Chromium Headless Shell across 1440px, 768px, and 390px viewports (0 console errors, 0 horizontal overflow, full 15-step SaaS lifecycle, binary `%PDF-`, `/i/[token]` portal, partial payment, CSV export, credit note, quote conversion, support ticket, API key, 2FA setup, `/admin` RBAC denial, sign-out, clean DB teardown).
- **Production Dependency Audit (`pnpm audit --prod`)**: **0 critical** (5 total: 3 high, 2 moderate — down from 48 total / 4 critical).
