# PromptToInvoice — Final Requirement Traceability Matrix

Version: 1.0 | Prepared: December 2026

## 1. Original Client Requirements (`C-01` – `C-15`)

| Client ID | Requirement | Status | Implementation Reference | Verification Evidence |
|---|---|---|---|---|
| `C-01` | Natural-language AI invoice creation + deterministic totals | `VERIFIED` (Math) / `BLOCKED` (AI key) | `packages/domain/src/financial/calculator.ts`, `/api/v1/workspaces/[w]/ai/generate`, `/w/[w]/ai` | `calculator.test.ts` (6/6), Playwright E2E; AI live call requires `OPENAI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY` |
| `C-02` | Cloud-based secure user accounts | `VERIFIED` | `/api/v1/auth/*`, `/(auth)/*`, `packages/domain/src/auth/*` | `auth.test.ts` (5/5), Playwright E2E (register, verify, login, 2FA, logout) |
| `C-03` | Full invoice lifecycle, PDF & payment tracking | `VERIFIED` | `/w/[w]/invoices/*`, `/api/v1/workspaces/[w]/invoices/*`, `/pdf`, `/payments` | `phase5-8-invoice-payments.integration.test.ts`, Playwright E2E (draft → edit → issue → `%PDF-` binary → `/i/[token]` → `$400` payment) |
| `C-04` | Reusable business profiles, branding & tax details | `VERIFIED` | `/w/[w]/businesses`, `/w/[w]/settings/taxes`, `/api/v1/workspaces/[w]/{profiles,tax-codes}` | `phase4-reusable-data.integration.test.ts`, Playwright E2E; S3 logo bucket `BLOCKED` on S3 creds |
| `C-05` | Reusable client data | `VERIFIED` | `/w/[w]/clients`, `/api/v1/workspaces/[w]/clients/*` | `phase4-reusable-data.integration.test.ts`, Playwright E2E |
| `C-06` | Dashboard & billing activity visibility | `VERIFIED` | `/w/[w]/dashboard`, `/w/[w]/reports`, `/api/v1/workspaces/[w]/reports` | Playwright E2E (live USD KPIs + CSV export verified) |
| `C-07` | USD/EUR US & Europe-first readiness | `VERIFIED` | `SUPPORTED_CURRENCIES`, `CHAR(3)`, currency-separated reports | Unit, integration & Playwright E2E verified; country e-invoicing matrix remains legal gate |
| `C-08` | Free Starter (5 invoices/mo, 1 profile) | `VERIFIED` | `seed.ts`, `/issue`, `/profiles`, `/members` | Transactional quota enforced at API layer |
| `C-09` | Professional \$15/mo tier | `BLOCKED` | `/pricing`, `/w/[w]/settings/billing`, `/api/v1/webhooks/stripe-billing` | Checkout & HMAC webhook built; needs Stripe sandbox/live keys |
| `C-10` | Business \$39/mo (profiles, seats, support, reports) | `VERIFIED` (Core) / `BLOCKED` (Stripe) | `/team`, `/businesses`, `/support`, `/reports` | All Business modules implemented & tested; Stripe key needed for live purchase |
| `C-11` | Enterprise custom (API, SLA, onboarding) | `VERIFIED` (API Keys & Sales) | `/w/[w]/settings/api`, `/admin/sales`, `/contact` | Scoped SHA-256 API keys & Sales Lead capture verified in E2E |
| `C-12` | Secure business, client & financial data | `VERIFIED` (App) / `PARTIAL` (Prod Ops) | `requireWorkspaceAccess`, `staff_members`, `docs/security-audit.md` | Next.js `15.5.29` (0 critical CVEs), `TEN-01`, `/admin` staff separation verified; prod DB password rotation required |
| `C-13` | Future payment/banking/accounting integration | `DEFERRED_APPROVED` | Feature flag `p2.stripe_connect`, `/w/[w]/settings/api` | Truthfully feature-flagged as P2 roadmap |
| `C-14` | Smart reminders & cash-flow intelligence | `VERIFIED` (Rules) / `BLOCKED` (Email) | `/w/[w]/reminders`, `/api/v1/workspaces/[w]/reminders` | `phase12-13-commercial.integration.test.ts`; email dispatch needs `RESEND_API_KEY` |
| `C-15` | Geographic, currency & e-invoicing expansion | `DEFERRED_APPROVED` | `docs/decisions.md` | Gated on country-by-country legal compliance matrix |

## 2. Master PRD Functional Requirements Summary
- **FR-001 (Marketing & SEO)**: `VERIFIED` (all public routes, live DB pricing, contact API, `robots.txt`, `sitemap.xml`).
- **FR-002 / FR-003 (Auth & Onboarding)**: `VERIFIED` (scrypt, HttpOnly sessions, TOTP 2FA, backup codes, rate limits, idempotent onboarding).
- **FR-010 – FR-012 (Workspaces, Profiles, Teams)**: `VERIFIED` (tenant isolation, seat & profile entitlements, role rank, last-owner protection).
- **FR-020 / FR-021 (Clients & Catalog)**: `VERIFIED` (search, duplicate suggestions, exact decimal rates, archive safety).
- **FR-030 – FR-034 (Manual Invoice, Calculator, Issuance, Binary PDF, Portal)**: `VERIFIED` (`FIN-01`, `FIN-02`, `%PDF-` binary download, `/i/[token]` customer portal).
- **FR-035 (Email Delivery)**: `BLOCKED` on `RESEND_API_KEY` / `EMAIL_FROM` (idempotent `delivery_attempts` + `outbox_events` ready).
- **FR-040 / FR-041 (AI Draft Generation)**: `BLOCKED` on `OPENAI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` (server adapter + Zod validation + quota ready).
- **FR-050 – FR-052 (Taxes, Currencies, Credit Notes)**: `VERIFIED` (seller-confirmed tax codes, USD/EUR separation, sequential `CN-XXXX` credit notes).
- **FR-060 (Manual Payments & Reversals)**: `VERIFIED` (`PAY-01`, overpayment guard, append-only reversals).
- **FR-070 / FR-071 (Dashboard & Aging Reports)**: `VERIFIED` (currency-separated KPIs, 5 aging buckets, formula-safe CSV export).
- **FR-080 – FR-082 (Billing & Entitlements)**: `BLOCKED` on Stripe keys for live checkout; entitlement resolver & webhook signature verification built.
- **FR-090 – FR-092 (Reminders, Support, Sales, Customer Success)**: `VERIFIED` (PostgreSQL-backed support tickets, sales leads, activation funnel, opt-in reminders).
