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
| **Phase 5** | Manual Invoice Engine, Draft Editor, Immutable Issuance, Credit Notes | `IMPLEMENTED_UNVERIFIED` | `15252e3` + latest | Live DB integration test passed (`FIN-01`, `FIN-02`, `PAY-01`); browser E2E pending Chrome open |
| **Phase 6** | Conversational AI Draft Composer (OpenAI / Gemini) | `BLOCKED` | `15252e3` | Server adapter, Zod validation, quota & UI complete; `BLOCKED` on `OPENAI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` |
| **Phase 7** | Binary PDF (`pdf-lib`), Hashed Portal (`/i/[token]`), Email Delivery Queue | `IMPLEMENTED_UNVERIFIED` | latest | Real `application/pdf` binary + SHA-256 `document_files` built; external email `BLOCKED` on `RESEND_API_KEY` |
| **Phase 8** | Manual Payments, Reversals, Dashboard KPIs, Aging Reports & CSV Export | `IMPLEMENTED_UNVERIFIED` | latest | Live DB integration test passed; formula-safe CSV + currency-separated KPIs; browser E2E pending Chrome |
| **Phase 9** | Stripe Subscription Billing, Hosted Checkout & HMAC-SHA256 Webhooks | `BLOCKED` | `15252e3` | Adapter, `/checkout/{success,cancel}` & idempotent webhook built; sandbox test `BLOCKED` on `STRIPE_SECRET_KEY` |
| **Phase 10** | Platform Admin Console, Staff RBAC, Feature Flags, User Suspension, Privacy | `IMPLEMENTED_UNVERIFIED` | latest | `/admin/*` & `/api/v1/admin/*` built with strict staff separation & fiscal retention hold; staff browser pass pending |
| **Phase 11** | Security Hardening, `pnpm audit`, Runbook & Production Readiness | `PARTIAL` | latest | Next.js patched `15.3.1 → 15.5.29` (0 critical CVEs), `runbook.md` & `security-audit.md` authored; DB password rotation, Docker host test & legal review pending |
| **Phase 12** | Commercial P1: Support Tickets, Sales CRM, CS Funnel, Payment Reminders | `IMPLEMENTED_UNVERIFIED` | latest | Live PostgreSQL migration `20261204000003` + APIs + UI + integration tests passing; browser pass pending Chrome |
| **Phase 13** | P2 Foundations: Quotes + Convert-to-Draft, Recurring Schedules, Hashed API Keys | `IMPLEMENTED_UNVERIFIED` | latest | Live DB tests passing; Stripe Connect, accounting sync & EU e-invoicing truthfully feature-flagged (`BLOCKED` / `DEFERRED_APPROVED`) |

## 2. Client Requirement Traceability Matrix (`C-01` – `C-15`)

| Client ID | Requirement | Status | Code / Route | Verification |
|---|---|---|---|---|
| `C-01` | Natural-language AI invoice drafts + exact math | `BLOCKED` (AI key) / `VERIFIED` (Math) | `/w/[id]/ai`, `packages/domain/src/financial/calculator.ts` | `FIN-01`, `FIN-02` unit tests pass; AI key required |
| `C-02` | Cloud-based secure user accounts | `VERIFIED` | `/api/v1/auth/*`, `/(auth)/*` | `auth.test.ts` (5/5), Phase 2 E2E browser pass |
| `C-03` | Full invoice lifecycle, PDF & payment tracking | `IMPLEMENTED_UNVERIFIED` | `/w/[id]/invoices/*`, `/pdf`, `/payments` | `phase5-8-invoice-payments.integration.test.ts` passes |
| `C-04` | Reusable business profiles & tax details | `VERIFIED` | `/w/[id]/businesses`, `/settings/taxes` | `phase4-reusable-data.integration.test.ts` passes |
| `C-05` | Reusable client CRM | `VERIFIED` | `/w/[id]/clients` | `phase4-reusable-data.integration.test.ts` passes |
| `C-06` | Dashboard & billing visibility | `IMPLEMENTED_UNVERIFIED` | `/w/[id]/dashboard`, `/reports` | Live currency-separated DB aggregates built |
| `C-07` | USD/EUR currency-safe readiness | `VERIFIED` | Domain engine, Prisma `CHAR(3)`, reports | Zero cross-currency sums; unit & DB tests pass |
| `C-08` | Free Starter (5 invoices/mo, 1 profile) | `VERIFIED` | Seeded `plans`, `issue/route.ts`, `profiles/route.ts` | Transactional quota enforced in API |
| `C-09` | Professional \$15/mo tier | `BLOCKED` | `/pricing`, `/settings/billing`, Stripe webhook | Needs Stripe sandbox/live keys & Price ID mapping |
| `C-10` | Business \$39/mo (profiles, seats, support, reports) | `IMPLEMENTED_UNVERIFIED` | `/team`, `/support`, `/reports`, `/businesses` | Needs Stripe keys + browser E2E pass |
| `C-11` | Enterprise custom (API, SLA, onboarding) | `IMPLEMENTED_UNVERIFIED` | `/settings/api`, `/admin/sales`, `/contact` | API keys live; SLA/integrations per contract |
| `C-12` | Multi-tenant & financial security | `VERIFIED` (Core) / `PARTIAL` (Prod) | `requireWorkspaceAccess`, `staff_members`, `security-audit.md` | `TEN-01` pass; prod DB password rotation required |
| `C-13` | Future payment/banking/accounting integration | `DEFERRED_APPROVED` | Feature flag `p2.stripe_connect`, `/settings/api` | Roadmap item; truthfully gated |
| `C-14` | Smart reminders & cash-flow intelligence | `IMPLEMENTED_UNVERIFIED` | `/w/[id]/reminders`, `reminder_rules` | Live DB test passes; worker email needs Resend |
| `C-15` | Geographic/e-invoicing expansion | `DEFERRED_APPROVED` | `docs/decisions.md` | Country compliance matrix required before claims |
