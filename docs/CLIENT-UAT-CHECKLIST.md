# PromptToInvoice — Client User Acceptance Testing (UAT) Checklist

Version: 1.0 | Prepared: December 2026

Use this checklist with staging credentials and sandbox provider keys before approving commercial launch.

## 1. Public Marketing & Conversion (`FR-001`)
- [ ] Visit `/`, `/features`, `/how-it-works`, `/pricing`, `/use-cases/{freelancers,consultants,agencies,small-businesses}`, `/about`, `/help`, `/contact`.
- [ ] Confirm `/pricing` displays live database-backed plan tiers (Starter Free, Professional \$15/mo, Business \$39/mo, Enterprise Custom).
- [ ] Toggle US Exclusive & EU Inclusive presets in the `/` synthetic preview card and confirm exact Decimal.js totals (`$1166.40` / `€120.00`).
- [ ] Submit an inquiry on `/contact` and confirm reference ID appears and enterprise/plan leads appear in `/admin/sales`.
- [ ] Confirm legal counsel has approved final text replacing draft `/privacy`, `/terms`, and `/cookies`.

## 2. Account Lifecycle, Security & 2FA (`FR-002`, `FR-003`)
- [ ] Register a new account, verify email via single-use link, and confirm unverified accounts cannot access `/w/*`.
- [ ] Sign in, complete 2-step guided onboarding, and verify Starter plan + primary Business Profile + `INV` sequence are provisioned once (no duplicates on repeat).
- [ ] Enroll RFC 6238 TOTP 2FA in `/w/[id]/settings/security`, save 8 backup codes, sign out, and sign back in with 6-digit TOTP code.
- [ ] Verify active sessions list and confirm "Revoke all other sessions" invalidates secondary browsers immediately.
- [ ] Test forgot-password → single-use reset link → confirm all prior sessions are revoked.

## 3. Multi-Tenant Isolation & Team RBAC (`FR-010`, `FR-012`)
- [ ] Create two separate workspaces (Tenant A & Tenant B); verify Tenant A receives scoped `404` when requesting Tenant B's workspace URL or API endpoints.
- [ ] Verify Workspace `OWNER` receives `"Platform Staff Access Required"` when visiting `/admin`.
- [ ] Verify Starter plan blocks inviting a 2nd seat (`429 QUOTA_EXCEEDED`).
- [ ] On Business/overridden seat limit, invite a `MEMBER`, accept via `/invite/[token]`, verify `MEMBER` cannot access `workspace.manage` or `invoices.issue`.

## 4. Profiles, Clients, Catalog & Seller-Confirmed Taxes (`FR-011`, `FR-020`, `FR-021`, `FR-050`)
- [ ] Add/edit/archive Business Profile, Client, Catalog Item, and Seller-Confirmed Tax Code (`EXCLUSIVE`, `INCLUSIVE`, `EXEMPT`, `REVERSE_CHARGE`).
- [ ] Confirm editing a client or catalog rate does **not** alter previously issued invoices.

## 5. Manual & AI Invoicing, PDF & Client Portal (`FR-030`–`FR-035`, `FR-040`–`FR-041`)
- [ ] Create a manual draft invoice (`10 × $120.00`, `8%` exclusive tax), edit draft, and issue as `INV-0001` (`$1296.00`).
- [ ] Verify issued invoice cannot be edited or deleted via UI or direct `PATCH`/`DELETE` API (`403`).
- [ ] Download binary PDF (`application/pdf`, A4 & Letter) and confirm accurate totals, immutable snapshot, and zero internal notes.
- [ ] Generate a Share Link, open `/i/[token]` in an incognito window, and verify customer-only view + `noindex`.
- [ ] *(After configuring `OPENAI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`)* Generate a draft via `/w/[id]/ai` and verify AI proposes line items while server calculates totals and asks tax clarifications.
- [ ] *(After configuring `RESEND_API_KEY`)* Send invoice email and verify delivery status updates.

## 6. Payments, Credit Notes, Dashboard & Reports (`FR-052`, `FR-060`, `FR-070`–`FR-071`)
- [ ] Record a `$400.00` partial manual payment → confirm status `PARTIALLY_PAID` and balance `$896.00`.
- [ ] Issue a `$100.00` credit note (`CN-0001`) → confirm balance reduces to `$796.00` while original invoice total remains `$1296.00`.
- [ ] Reverse payment with reason → confirm ledger preserves original payment and recalculates open balance.
- [ ] Open `/w/[id]/reports`, switch between `USD` and `EUR` (never summed together), verify aging buckets, and download formula-safe CSV export.

## 7. Billing, Quotes, Recurring, Reminders, Support & Admin (`FR-080`–`FR-092`)
- [ ] *(After configuring Stripe test keys)* Complete Stripe Checkout upgrade, confirm `/checkout/success` waits for verified webhook, and verify entitlements update.
- [ ] Create a Quote and click **Convert to Invoice Draft**.
- [ ] Create a Recurring Invoice schedule, an opt-in Payment Reminder rule, a Support Ticket, and a scoped hashed API Key (`pti_...`).
- [ ] Sign in via `/admin-login` as a bootstrapped `SUPER_ADMIN` with MFA enabled, verify Overview, Sales Leads, Support Queue, Customer Success Activation Funnel, Feature Flags, and redacted Audit Trail.
