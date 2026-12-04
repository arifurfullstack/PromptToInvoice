# PromptToInvoice — Implementation Status Tracker

Last Updated: 2026-12-04 | Implemented: **Phases 0 through 10 (Core P0 + P1/P2 Foundations)**

Status Legend: `NOT_STARTED` | `IN_PROGRESS` | `IMPLEMENTED_UNVERIFIED` | `VERIFIED` | `BLOCKED` | `DEFERRED_APPROVED`

## Phase Overview

| Phase | Scope | Status | Verification Evidence & Blockers |
|---|---|---|---|
| **Phase 0** | Discovery, Architecture, ADRs, Permissions, Calculation Policy | `VERIFIED` | `docs/{PRD,architecture,permissions,calculation-policy,decisions,api,implementation-status}.md` |
| **Phase 1** | Monorepo, Live PostgreSQL/Prisma, Base Web App, Vite UI Workbench, Worker | `VERIFIED` | Commit `36ff187`; 57 live PostgreSQL tables, idempotent seed 2x |
| **Phase 2** | Authentication, Tenancy, Onboarding, RBAC, 2FA, Platform Admin Foundations | `VERIFIED` | Commit `ec8ed8d`; migration `20261204000002_phase2_auth_mfa`, E2E browser verified |
| **Phase 3** | Public Marketing Site, Live DB Pricing, Contact API, Help, Legal, SEO, Admin Shell | `VERIFIED` | Commit `41903a1`; 23 public/app routes, desktop & mobile verified |
| **Phase 4** | Business Profiles, Clients, Catalog, Seller-Confirmed Tax Codes | `VERIFIED` | Commit `323b9b6`; 8 CRUD APIs, 4 UI pages, live PostgreSQL integration test |
| **Phase 5** | Manual Invoice Engine, Deterministic Finance & Immutable Issuance | `IMPLEMENTED_UNVERIFIED` | Split-view editor, atomic numbering, Starter 5/mo quota, immutable snapshots, duplicate & void; pending browser walkthrough |
| **Phase 6** | Conversational AI Draft Generation | `BLOCKED` | Server-side OpenAI/Gemini adapter + Zod schema + quota + UI implemented; `BLOCKED` on missing `OPENAI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` |
| **Phase 7** | PDF Printable Document, Secure Portal (`/i/[token]`), Email Queue | `IMPLEMENTED_UNVERIFIED` | Hashed share tokens, `/i/[token]` portal, printable PDF route & delivery attempt queue built; external email `BLOCKED` on missing `RESEND_API_KEY` & S3 storage `BLOCKED` on missing `S3_*` |
| **Phase 8** | Manual Payments, Reversals, Receivables Ledger, Reports & CSV Export | `IMPLEMENTED_UNVERIFIED` | Transactional partial/full payments, append-only reversals, currency-separated USD/EUR aging reports & formula-safe CSV export; live DB integration test passes; pending browser walkthrough |
| **Phase 9** | Stripe Subscription Billing, Hosted Checkout & Signed Webhooks | `BLOCKED` | Hosted Checkout, `/checkout/{success,cancel}`, and HMAC-SHA256 idempotent webhook handler built; live sandbox verification `BLOCKED` on missing `STRIPE_SECRET_KEY` / `STRIPE_BILLING_WEBHOOK_SECRET` |
| **Phase 10** | Platform Admin Console, Feature Flags & Privacy Retention Hold | `IMPLEMENTED_UNVERIFIED` | Separate staff RBAC dashboards, `/api/v1/admin/feature-flags`, `/api/v1/privacy-requests` (auto fiscal retention hold); pending staff browser walkthrough |
| **Phase 11–13** | P0 Launch Hardening, Commercial P1 & P2 Integrations | `BLOCKED` | Deferred pending external provider credentials (AI, Stripe, Resend, S3), Docker host validation, legal counsel review, and full E2E browser pass |

## Provider Verification Status
- **Live PostgreSQL 18.7**: `LIVE VERIFIED` (57 tables, 2 forward-only migrations, 6/6 integration tests).
- **OpenAI / Gemini AI**: `BLOCKED` — set `OPENAI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`.
- **Stripe Billing**: `BLOCKED` — set `STRIPE_SECRET_KEY` and `STRIPE_BILLING_WEBHOOK_SECRET`.
- **Resend Email**: `BLOCKED` — set `RESEND_API_KEY` and `EMAIL_FROM`.
- **Google OAuth**: `BLOCKED` — set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- **S3 Private Storage / Docker CLI**: `BLOCKED` — credentials / local Docker CLI not provisioned.
