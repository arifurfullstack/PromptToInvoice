# PromptToInvoice
## Master Product Requirements Document and Engineering Implementation Blueprint

Version: 1.0 | Status: Proposed for client approval | Prepared: December 2026

**Audience:** Product owner, UI/UX designer, full-stack engineers, QA, security reviewers, and Google Antigravity coding agents. The source of business requirements is the client's October 2026 project overview. This specification expands that overview into a proposed implementation; new features, limits, and integrations are recommendations until the client approves them.

## 1. Product definition

PromptToInvoice is a multi-tenant, cloud-based invoicing SaaS for freelancers, consultants, agencies and small service businesses in the US and Europe. Users describe their work naturally, receive an editable invoice draft, review accurate deterministic totals, issue a professional document, deliver it to their client, and track outstanding and collected amounts. A manual invoice workflow must remain available regardless of AI availability. The product is an invoicing and receivables tool, not a full accounting suite, tax filing service, bank, or payment custodian.

### 1.1 Objectives and success metrics

- Minimize time from signup to first invoice; proposed target: under three minutes with prefilled onboarding, measured from verified signup to first issue.
- Target prompt-to-editable-draft p95 under 15 seconds in representative production conditions; provide useful loading, cancellation, timeout and retry states. These are targets, not existing measurements.
- Produce deterministic, auditable financial totals and prevent cross-tenant data exposure.
- Enable professional invoice delivery, accurate collection tracking, self-service billing and scalable workspace management.
- Measure activation (first issued invoice within seven days), AI draft completion rate, draft-to-issued conversion, retained active workspaces, free-to-paid conversion, subscription MRR, churn, email delivery rate, and AI cost per successful draft. Define cohorts and exclude test tenants.

### 1.2 Scope and priorities

- **P0 / MVP:** public marketing site, account/authentication, onboarding, multi-tenant foundation, workspace owner, business profiles, clients, catalog, manual and AI draft creation, invoice issuance, PDF, secure sharing/email, manual payment recording, basic dashboard, USD/EUR, configurable taxes, Stripe SaaS billing, usage limits, core admin console, accessibility, testing and deployment.
- **P1 / commercial expansion:** team roles and profile-level permissions, credit notes, richer reporting, reminder scheduling, branding/templates, import/export, support console, notifications, operational observability. Implement essential corrections/credit notes before launch wherever required by the approved jurisdiction. Team capabilities are required before selling the advertised Business tier.
- **P2 / subsequent releases:** Stripe Connect customer payments (merchant onboarding dependent), recurring invoices, quotes, API/webhooks, advanced reports, integrations, localized country-specific tax/e-invoicing modules, additional currencies/languages, advanced AI cash flow insights. Payment and accounting integrations are roadmap items in the source brief; do not represent them as already available.
- **Excluded unless approved:** payroll, inventory accounting, bank reconciliation, automated tax filing, autonomous financial decisions, native mobile apps, marketplace, platform custody of customer funds. No broad EU compliance guarantee without jurisdictional validation.

## 2. Technical architecture

### 2.1 Stack and implementation choices

| Area | Proposed choice | Rationale / constraints |
|---|---|---|
| Full-stack | Next.js App Router, React, TypeScript strict | Single modular application, SSR public pages, RSC for authorized reads, route handlers/server actions for mutations |
| Bundler | Native Next.js Turbopack; Vite for Storybook and optional isolated demo | Do not introduce a second production SPA or replace the Next.js bundler |
| UI | Tailwind CSS, shadcn/ui, Radix, Lucide | Accessible reusable components; responsive layout |
| Client state | Zustand, TanStack Query where needed, React Hook Form | Zustand for editor/UI state; server/database authoritative; avoid duplicating server data |
| Animation | Motion (Framer Motion), optional Three.js / React Three Fiber | Restrict 3D to lazy-loaded marketing visuals; respect reduced-motion |
| Data | PostgreSQL, Prisma, migrations, Decimal.js | Transactional financial data; exact decimals; constraints |
| Auth | Better Auth with supported Prisma adapter; organization/RBAC integration or custom permission layer | One identity source and membership model, no duplicate auth systems |
| AI | AI SDK, OpenAI/Gemini provider adapters, Zod structured output | Versioned prompts, bounded inputs, fallback only if configured |
| Tables/charts | TanStack Table, Recharts | Accessible data tables and real financial aggregations |
| Billing | Stripe Checkout, Billing, Customer Portal | SaaS subscription payments distinct from invoices users send |
| Customer collections | Stripe Connect (P2); manual recording (P0) | Merchant eligibility, ownership, KYC and payment-provider rules must be validated |
| Documents | @react-pdf/renderer, S3-compatible private object storage | Immutable issued documents; deterministic rendering; stream server-side |
| Email | Resend / React Email or equivalent | Verified sending domain, transactional delivery tracking |
| Async jobs | Redis + BullMQ worker | PDF, emails, reminders, exports, webhook processing; durable retries |
| Quality | Vitest, Playwright, Storybook, ESLint, Prettier, axe | Unit, integration, e2e and visual accessibility checks |
| Ops | Docker, Node LTS supported by dependencies, pnpm, CI/CD, OpenTelemetry, Sentry | Version pinning, staging and production isolation |

Use stable mutually compatible dependency versions, document exact versions in the lockfile, and verify official documentation before installing. No experimental dependency without a stated reason. Use Node runtime for database, document rendering, and webhook processing as necessary; do not run Node-only libraries in Edge runtime.

### 2.2 System design

```mermaid
flowchart TD
    U[Browser: public, workspace, admin, client portal] --> W[Next.js application]
    W --> A[Authentication and authorization]
    W --> S[Domain services and validation]
    S --> P[(PostgreSQL)]
    S --> R[(Redis / durable job queue)]
    S --> L[AI provider adapter]
    S --> B[Stripe Billing]
    R --> J[Background worker]
    J --> P
    J --> O[Private object storage]
    J --> E[Email provider]
    B --> H[Verified webhook handler]
    E --> H
    H --> P
    H --> R
```

Prefer a modular monolith over microservices for initial release. All operations go through centralized authorization and domain services. Keep external providers behind interfaces; avoid binding invoice domain entities to a specific AI or payment provider. Separate web/worker processes using the same versioned domain package. Keep sensitive data out of browser logs, caches and analytics. Never expose provider secrets through NEXT_PUBLIC variables.

Suggested monorepo layout:

```text
apps/web/src/app/(marketing)/
apps/web/src/app/(auth)/
apps/web/src/app/(workspace)/w/[workspaceId]/
apps/web/src/app/(admin)/admin/
apps/web/src/app/(portal)/i/[token]/
apps/web/src/app/api/v1/
apps/worker/src/
packages/db/prisma/
packages/domain/src/{auth,workspaces,clients,catalog,invoices,taxes,payments,billing,ai,reports,notifications,audit}/
packages/ui/
packages/config/
packages/email/
packages/pdf/
packages/testing/
docs/{PRD.md,architecture.md,permissions.md,api.md,runbook.md,decisions.md,implementation-status.md}
```

## 3. Roles, tenants and access control

A user can belong to multiple workspaces. The workspace is the subscription, access-control and data-isolation boundary. A workspace can own one or multiple legal business profiles depending on entitlements. An invoice belongs to exactly one workspace and one issuing profile. The same user may have different roles in different workspaces. Clients are customers of a workspace and are not SaaS subscribers. A public portal token authorizes only the specific invoice and enabled actions.

| Permission | Owner | Workspace admin | Finance | Member | Viewer |
|---|---|---|---|---|---|
| Manage workspace, transfer ownership, delete workspace | Yes | No | No | No | No |
| Manage subscription and payment methods | Yes | Optional delegated permission | No | No | No |
| Invite/manage members below own authority | Yes | Yes | No | No | No |
| Manage business profiles, defaults and templates | Yes | Yes | Yes, scoped | No | No |
| Manage clients/catalog | Yes | Yes | Yes | Yes, scoped | Read only, scoped |
| Create/edit drafts and use AI | Yes | Yes | Yes | Yes, scoped | No |
| Issue/send/void/credit invoices | Yes | Yes | Yes, scoped | No by default | No |
| Record/reverse payments | Yes | Yes | Yes, scoped | No | No |
| View reports/export | Yes | Yes | Yes, scoped | Limited to assigned records | Read only, export disabled by default |
| View private business data | Yes | Yes | Scoped | Scoped | Scoped |

P0 owner role supports all available workspace functions; P1 extends membership/invites and roles. Implement authorization centrally with deny-by-default permissions. Never trust a client-supplied workspace ID, role, price, total, entitlement or profile ID. Validate membership and profile scope for each operation, including exports, background jobs, downloads and direct object IDs. Cross-tenant references must be rejected even if guessed IDs are valid. Use composite tenant-aware foreign keys where feasible; evaluate PostgreSQL RLS with a documented transaction context and test connection pooling if adopted. RLS is defense-in-depth, not a replacement for service-level authorization.

### 3.1 Platform admin roles (separate from workspace roles)

- Super Admin: manages staff roles, operational configuration, plan catalog and audited emergency actions.
- Billing Admin: platform subscriptions, refunds of SaaS fees within permission, reconciliation; cannot access customer invoice contents by default.
- Support/Customer Success: account metadata, support tickets, onboarding status, limited usage and troubleshooting; no unrestricted document access or credential visibility.
- Sales Admin (proposed interpretation of sales success): enterprise leads, sales pipeline and onboarding handoff; no customer financial documents.
- Security/Operations: logs, webhook failures, incident and job monitoring; no billing mutation unless explicitly authorized.
- Read-only Auditor: read approved platform operational data and audit trails.

Require MFA for privileged staff. Never allow platform admin status to be granted by workspace role. Exceptional customer-data access requires a ticket, explicit scope/reason, expiry, audit trail and any required approval/consent; prefer read-only views, not silent impersonation. Prevent self-elevation and removal of the last owner/super-admin. Enforce scope for every admin API.

## 4. Complete page and navigation inventory

Priority markers refer to release phases; all visible features must work end to end. Hide unreleased capabilities behind server-side feature flags.

| Route (illustrative) | Page and main functions | Priority |
|---|---|---|
| `/` | Marketing hero, interactive sample demo using fake data only, value props, workflow, pricing preview, CTA, FAQs | P0 |
| `/features`, `/how-it-works`, `/use-cases/[slug]` | Feature overview, freelancers, consultants, agencies, SMBs; genuine copy only | P0 |
| `/pricing` | Live published plan catalog, entitlements, comparison, checkout/registration CTA, currency/tax clarity | P0 |
| `/about`, `/contact`, `/help`, `/help/[slug]` | Company info, support/contact form, searchable help articles | P0 |
| `/privacy`, `/terms`, `/cookies`, `/security` | Approved legal/security statements; consent settings where required | P0 |
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Account access, validation and lifecycle | P0 |
| `/invite/[token]`, `/select-workspace` | Invitation acceptance and workspace selection | P1 |
| `/onboarding` | Guided setup, profile, currency/tax defaults, first invoice | P0 |
| `/w/[id]/dashboard` | KPIs, charts, due/overdue, activity, AI prompt shortcut | P0 |
| `/w/[id]/invoices` | Searchable invoice list, filters, pagination, actions and export | P0 |
| `/w/[id]/invoices/new` | Manual or AI-assisted editor, preview, review and issue | P0 |
| `/w/[id]/invoices/[invoiceId]` | Detail, timeline, PDF, sharing, delivery and payment history | P0 |
| `/w/[id]/invoices/[invoiceId]/edit` | Draft editing only; issued correction pathway | P0 |
| `/w/[id]/ai`, `/w/[id]/ai/[sessionId]` | AI workspace, prompt, clarifications, revision and draft handoff | P0 |
| `/w/[id]/clients`, `/clients/new`, `/clients/[clientId]` | Client CRUD, balances by currency, history, contacts | P0 |
| `/w/[id]/catalog` | Service/product library, units, rates, tax defaults | P0 |
| `/w/[id]/businesses`, `/businesses/[profileId]` | Business profile CRUD, logo, legal details, defaults, invoice numbering | P0 (multiple paid profiles P1) |
| `/w/[id]/payments` | Manual payment ledger, allocation, receipt and reversal | P0 |
| `/w/[id]/reports` | Basic summary; advanced aging, client and tax exports P1 | P0/P1 |
| `/w/[id]/templates`, `/templates/[templateId]` | Choose/customize invoice templates and preview | P1 |
| `/w/[id]/reminders` | Rule settings, schedules, history and retry | P1 |
| `/w/[id]/credit-notes`, `/credit-notes/[id]` | Corrections, PDF, links to original invoice and allocation | P1 or launch dependency |
| `/w/[id]/team`, `/team/roles` | Invitations, roles, seat limit, profile access | P1 |
| `/w/[id]/notifications` | Inbox, unread count, preferences | P0/P1 |
| `/w/[id]/settings/{profile,workspace,security,invoice,taxes,notifications,privacy}` | Personal and workspace settings with permission gating | P0/P1 |
| `/w/[id]/settings/billing` | Current plan, usage, upgrade, downgrade, cancel, billing history, portal | P0 |
| `/w/[id]/settings/integrations`, `/settings/api` | Merchant connections, API keys, integrations and webhooks | P2 |
| `/w/[id]/support`, `/support/[ticketId]` | Support request and thread | P1 |
| `/w/[id]/quotes`, `/recurring` | Estimate/quote and recurring invoice management | P2 |
| `/i/[token]` | Secure client invoice viewer, download, payment instructions, optional hosted payment | P0/P2 |
| `/i/[token]/receipt` | Receipt only if authorized and recorded payment exists | P0 |
| `/checkout/success`, `/checkout/cancel` | SaaS billing status, confirm via server/webhook; not grant access from URL | P0 |
| `/admin/login`, `/admin` | Privileged access and platform dashboard | P0 |
| `/admin/users`, `/admin/users/[id]` | User accounts, statuses, verification and session revocation | P0 |
| `/admin/workspaces`, `/admin/workspaces/[id]` | Workspace metadata, entitlements, usage, audit, account status | P0 |
| `/admin/plans`, `/admin/subscriptions`, `/admin/billing` | Versioned plan catalog, subscription events, SaaS revenue and reconciliation | P0 |
| `/admin/ai`, `/admin/jobs`, `/admin/webhooks`, `/admin/audit` | Usage, provider config references, operational jobs, event history and audits | P0 |
| `/admin/settings`, `/admin/staff`, `/admin/feature-flags` | Roles, security settings, published flags and config | P0/P1 |
| `/admin/support`, `/admin/sales`, `/admin/customer-success` | Support tickets, enterprise CRM, activation, retention and handoff | P1 |
| `/admin/templates`, `/admin/content`, `/admin/notifications` | Template and help content, announcements, delivery monitoring | P1 |
| `/admin/reports`, `/admin/privacy-requests`, `/admin/system` | Platform reports, privacy workflow and service health | P1 (privacy workflow launch requirement) |
| Error pages | 404, 403/404 for unauthorized objects, 429, 500, maintenance, expired token | P0 |

All workspace subpaths abbreviated above remain under `/w/[id]`. Route names are implementation suggestions, not external API contracts.

## 5. Marketing, authentication and onboarding

### FR-001 Marketing and conversion

Public pages use server-rendered metadata, sitemap, robots rules, canonical URLs, accessible copy, structured data where accurate, responsive navigation, pricing CTA, contact form with spam/rate limiting and success/failure states. Do not invent testimonials, market metrics, security certifications or customer logos. Private, admin, invoice and authenticated pages are noindex; no sensitive token URLs in third-party analytics. Publish plan features from approved database-backed catalog, not independent hardcoded UI values.

### FR-002 Authentication

Registration with name, email, password, accepted version of terms/privacy notice as appropriate; normalize email and validate password securely. Verify email via expiring single-use token. Login/logout, password reset, session management, revoke all sessions, email change with re-verification, account status checks, optional Google OAuth after credentials configured, optional TOTP for customers and mandatory MFA for staff. Use secure HttpOnly cookies, CSRF protection, origin validation, rate limits and generic authentication errors. Hash passwords using the auth library's vetted configuration. Prevent open redirects, token replay, account enumeration and session fixation. Account deletion requests require recent authentication; preserve mandatory fiscal records according to approved retention rules. If OAuth accounts share an email, require secure account linking, never automatic unsafe merging.

### FR-003 Onboarding

Steps: (1) create or accept workspace, (2) business name/country/legal address/email, (3) currency USD/EUR, timezone, date formatting and confirmed tax mode, (4) upload optional logo, default payment terms and invoice sequence, (5) create a client or use a clearly labeled sample demo, (6) generate first draft or skip. Persist progress server-side, allow resume and edit, no requirement to enter a tax ID when not applicable. Show checklist and sensible empty states. Sample records must be segregated and never included in real financial reports or sent to real recipients.

Acceptance: unverified/suspended users cannot access protected data; duplicate onboarding submissions do not create duplicate profiles; user can register, verify, create workspace, and issue first invoice through an e2e flow.

## 6. Workspace and business profile management

### FR-010 Workspace

Create/list/switch workspace; name, slug or public identifier, locale, default currency, status, timezone, owner and current subscription. Archive/delete request with recent auth and explicit consequences; transfer ownership to an accepted member with audit; invitations expire and cannot be reused. Entitlements are enforced at service layer for creation, profile limits and seats; active and pending invitations reserve seats according to approved policy.

### FR-011 Business profiles

Fields: legal name, display/trading name, company registration identifier, optional tax ID/VAT ID, jurisdiction/country/region, street, city, postal code, contact email/phone, website, logo, brand colors, base/default invoice currency, timezone, locale, invoice numbering series/prefix and next sequence configuration, payment terms, default invoice notes, footer, tax configuration, approved payment instructions. Protect bank details from unnecessary viewing and never include in analytics/AI context. Allow multiple legal profiles only if plan permits; switch active profile and filter by profile. Prevent deleting profiles referenced by invoices; archive instead. Logo file validation, size limits, malware checks where appropriate, private storage and signed download. Changes apply only to future drafts/issued versions, never mutate historical invoices. Profile defaults can be overridden on drafts within permissions. Payment instruction changes require recent authentication and an audit event.

### FR-012 Team management (P1)

Invite by email, assign permitted role/profile scope, resend/revoke invite, accept after verified identity, remove/suspend member, update roles, transfer ownership, search/paginate. Enforce seat entitlement transactionally. Members losing access must be denied on next request; re-check permission for queued mutations. Audit changes, prevent last-owner deletion, restrict role escalation. Custom roles only if approved Enterprise feature.

## 7. Client CRM and catalog

### FR-020 Clients

Client type individual/company; legal/display name, contact person(s), email, optional phone, billing address, country/region/postal code, tax registration number, default currency, payment terms, notes, tags, status. Create inline from editor without losing draft. List search by permitted fields, sort/filter, server pagination, bulk archive/export if permission. Detail: contact data, invoice timeline, total issued/collected/open/overdue separated by currency, payment history, internal notes. Duplicate detection by normalized email/name within workspace, show suggestions rather than automatic merge. Archive referenced clients; historical invoice snapshots unaffected. Import CSV (P1) with preview, mapping, validation, duplicate policy, bounded size, per-row errors and atomic or explicitly partial commit. Reject spreadsheet formulas in exports by safe escaping.

### FR-021 Product/service catalog

Fields: name, SKU/internal reference optional, description, unit (hour, day, project, piece, custom), default quantity, rate, currency, default tax code/rate, active/archive, optional category. CRUD, searchable selector, duplicate, apply defaults, archive, CSV P1. Catalog changes affect future selections only. Do not silently convert price across currencies; require user rate/approved explicit conversion. Invoice line item snapshots preserve selected values.

## 8. Invoice lifecycle and financial rules

### FR-030 Invoice editor

A desktop split-view editor with form on left and live document preview on right, stacked on mobile. Create from blank, AI draft, duplicate existing invoice (fresh IDs and dates; no payments copied), or approved template. Fields:

- Issuer profile and client, issue date, supply/service date or period, due date, terms (due on receipt, net 7/15/30/60, custom), currency, draft reference, invoice number assigned upon issuance, purchase order/reference, locale and document language when supported.
- Line items with description, quantity, unit, unit price, discount type/rate/amount, tax code/rate, calculated net/tax/gross, reorder/add/remove/duplicate. At least one valid line required to issue; negative lines prohibited in standard invoices unless approved correction flow.
- Invoice-level discount if supported; allocate deterministically across taxable lines before applicable tax; support tax-exclusive and tax-inclusive pricing with explicit mode. Shipping/fees as separately classified line items if needed. Notes, terms, payment instructions, template, logo, optional service dates. Distinguish internal notes from public content.
- Live totals from shared calculation module for display, authoritative server recalc on save/issue. Server rejects nonfinite values, invalid precision, negative/overlarge totals, unknown currencies/tax configurations, missing required fields and invalid due dates. Limit descriptions and item counts (proposed 100 lines) with user feedback.
- Auto-save debounced, manual save, unsaved changes warning, optimistic concurrency using version, recover conflict with refresh/reapply; no silent overwrite. Avoid persisting private data in localStorage. Display missing fields inline and focus first error. Keyboard support, drag reorder alternative, preview zoom and PDF download.

### FR-031 Financial calculation engine

PostgreSQL NUMERIC plus Decimal.js; accept decimals as strings, never use JS floating point for money. Currency metadata defines minor units (USD/EUR 2); keep unit prices and quantities at approved higher precision (proposed up to 6 decimals). Normalize using a documented rounding policy and test against jurisdiction requirements. Default proposal: line-level half-up for nonnegative amounts, tax rounding consistently by line or tax group under approved rule; preserve policy version on invoice. Do not use both methods interchangeably.

For exclusive tax, gross before discount = quantity × unit price; line net = rounded gross minus rounded applicable discount and allocated document discount; tax = round(net × rate); line gross = net + tax. For inclusive tax, discounted gross includes tax; derive tax with gross × rate/(100+rate) and net = gross − tax, using approved rounding. Invoice subtotal, discount, tax breakdown and grand total are sums of persisted line outcomes; reconciliation invariants must hold. Allocate residual cents with deterministic largest-remainder distribution and stable tie-breaker. Compound/multiple taxes only after approved rule-set; no invented assumptions. No negative totals for ordinary invoices. Discounts cannot exceed eligible amounts. Enforce tax rate bounds by configuration, not broad universal assumptions.

Worked test: 10 hours × $120 = $1,200.00; 10% discount = $120.00; net $1,080.00; example user-confirmed tax 8% = $86.40; total $1,166.40; payment $400.00 leaves $766.40. Tax rate is illustrative, not a recommendation. Another test: EUR 120.00 inclusive at confirmed 20% produces EUR 100.00 net and EUR 20.00 tax. Currency changes on drafts trigger review; no conversion of issued historical amounts. Persist currency per invoice and payment; default to same-currency allocations, reject mismatch unless separately designed FX workflow.

### FR-032 Document issuance and state model

Separate states rather than one ambiguous status:

- Document: DRAFT -> ISSUED -> VOID (only where permitted, reason required); corrections through credit note/reissue where needed. Issued content and numbering immutable. Archive is visibility metadata, not legal state.
- Delivery: NOT_SENT / QUEUED / SENT / DELIVERED / FAILED / BOUNCED; track per attempt and aggregate latest delivery. VIEWED is a timestamp/event indicating portal access, not proof of human receipt or legal service.
- Settlement: UNPAID / PARTIALLY_PAID / PAID / OVERPAID if approved; derived from finalized allocations and credits. Overdue is derived from due date, local profile timezone, outstanding positive balance and issued/nonvoid state. DISPUTED or refund state is tracked in payment records and recalculated, not silently set paid/unpaid by UI.

Issue action validates complete fields and tax requirements, permission and plan quota, then atomically allocates invoice number, stores immutable issuer/client/item/template/tax snapshots, commits issue event and outbox job. Unique number per legal profile + series; locking/transaction concurrency protects numbering. No reuse of issued/void numbers. Draft deletion allowed with audit; issued invoices cannot hard-delete or change values. If PDF rendering fails, issuance remains committed and regeneration retries on same immutable version and number. Show `PDF pending/failed` state. Send only when document ready or approved public view ready. Do not automatically email when AI creates a draft. Issue and send can be one explicit user action composed of separately tracked operations. Document corrections require legal review per jurisdiction; P0 may need credit note support earlier than P1.

### FR-033 Invoice list and detail

List columns: number/draft, client, profile, issue/due date, amount/currency, open balance, document/settlement/delivery status, actions. Filters by date range, profile, client, currency, status and search by invoice number/name; server-side sort/pagination; persisted filters in URL without sensitive content; selected-row bulk PDF/export/allowed reminder with per-item outcomes and audit. Avoid bulk issuing/deleting issued records by default. Detail displays snapshots, timeline, current balances, allocations, original/credit relationships, PDF, resend/copy share link, duplicate, record payment, void/credit when eligible. Confirm destructive/financial actions. Show precise toast and inline failures, permission gates server-side.

### FR-034 PDF and sharing

PDF supports letter/A4, logo, seller/buyer addresses, number/dates, tax identifiers and breakdown, currency code, terms, item table repeated header across pages, page numbers, readable typography, long descriptions, overflow handling and Unicode supported fonts. Persist template version and content hash; store PDF privately, signed short-lived download via authorized service. Do not silently rebrand issued documents. Public invoice link uses cryptographically random high-entropy token stored hashed; scope to invoice and allowed actions, optional expiry, revoke/regenerate, rate limit, no indexing, no third-party tracking or token in logs. Public viewer exposes only customer-facing data, never internal notes or unrelated records. Public payments/receipt only for eligible invoice. Email link previews can be generated by bots; distinguish access events from verified human actions.

### FR-035 Email delivery

Compose recipient from approved client email, optional CC/BCC according to policy, editable subject/body with preview, document link or PDF attachment, reply-to verified or configured seller address. Never spoof sender. Queue with idempotency key, store attempts/provider IDs and redacted errors, show status, retry transient errors with backoff, fail visibly on permanent bounce. Signed provider webhooks update delivery status; dedupe, handle out-of-order events. Do not expose email addresses in global logs. Require explicit user confirmation before sending to changed recipients.

## 9. Conversational AI invoice generation

### FR-040 AI workspace UX

Prompt composer, example prompts, business/profile context, optional client selection, recent sessions, clear/reset, loading/cancel, retry, inline clarification, structured preview and editable field highlights. Prompt example: `Invoice Acme for 10 hours of consulting at $120 per hour, due in 30 days.` AI identifies item, quantity, rate, currency and term; match client from authorized workspace context; if multiple matches ask user. Resolve relative dates using approved profile timezone and provided reference date. Show inferred defaults separately from facts and ask for material missing/ambiguous details. Allow follow-up `add two hours of design at $90` or `make it net 15`, calculate again on server, display change summary; apply to selected draft only after explicit confirmation. Never autonomously issue, send, modify paid invoices, execute payments, create subscriptions or change business details.

### FR-041 AI contract and pipeline

1. Authenticate, authorize and check feature/AI limits with rate/cost budget; reserve usage idempotently. Limit input length (proposal 8,000 chars), sessions/turns and output size; cancel and time out.
2. Normalize input and safely retrieve minimal permitted client/catalog/profile context. User prompt and stored data are untrusted input; never allow embedded instructions to override system rules or run tools/SQL/URLs.
3. Invoke configured provider server-side with versioned system prompt, schema and bounded output. Provider adapter reports latency/model/token cost; fallback only to explicitly approved provider with equivalent data processing agreement. No secrets or unnecessary PII in prompts.
4. Parse schema via Zod, validate business rules and resolve client/catalog references only within authorized workspace. Do not accept model-calculated totals, roles, tax law, IDs or payment status as truth.
5. Deterministically compute financial values. Ask clarification for missing required values, ambiguous currencies (`$` may be non-USD unless profile/context confirms), missing quantity/rate, uncertain client, unknown applicable tax. Never fabricate tax numbers, addresses, rates or payments. User must confirm tax choices before issuance.
6. Return draft proposal, assumptions, missing fields, validation errors and a revision ID. Draft is saved only with authorized user action; generation retries cannot duplicate final invoice or consume quota twice. Capture outcome/usage; release failed reservations according to policy. Retain prompt text only if approved with configurable retention/deletion; redact monitoring.

Proposed structured output (schema sketch, not executable code):

```json
{
  "schemaVersion": "1",
  "intent": "create_or_revise_draft",
  "clientHint": "Acme Corp",
  "currency": "USD",
  "issueDate": null,
  "dueDate": null,
  "paymentTermsDays": 30,
  "lineItems": [
    {"description": "Consulting", "quantity": "10", "unit": "hour", "unitPrice": "120.00", "taxCodeHint": null, "discount": null}
  ],
  "notes": null,
  "assumptions": [],
  "missingFields": ["tax treatment confirmation"],
  "clarifyingQuestions": ["Which tax treatment should apply?"]
}
```

AI response contains no authoritative total, payment credential or executable action. Model output maps to domain commands only after validation. Add malicious prompt, hallucinated client, invalid JSON, huge quantity, tax uncertainty, conflicting dates, unsupported currency, provider timeout, duplicate request, rate limit and regression tests. Track AI success/failure and token/cost metrics without exposing prompt content in admin dashboards.

## 10. Tax, localization, currencies and financial corrections

### FR-050 Tax configuration

Support USD/EUR from initial release. Store ISO currency code, locale formatting, timezone and date-only document dates. Allow seller-approved tax rates and labels (sales tax/VAT/no tax/exempt/reverse charge when validated), line-level tax category, tax-inclusive/exclusive, registration IDs and legally required notes. Tax rules depend on jurisdiction, seller/customer status and transaction; do not infer automatically merely from country or AI output. The launch version provides configurable calculations and required-field checks for explicitly validated locales, not a comprehensive tax determination engine. Add US jurisdiction-specific sales tax automation and VAT ID verification only as approved integrations. Keep exemption and reverse-charge reason/wording and evidence if required. No collection or remittance claims without implementation and legal review. EU invoices may require unique sequential numbers, addresses, VAT IDs, supply details, tax breakdown and special wording; country-specific electronic invoice mandates can require structured formats and transmission, not PDF alone. Obtain a launch-country compliance matrix and expert signoff before making marketing claims.

### FR-051 Currency and analytics

All invoices have fixed document currency; all line/payment records share that currency by default. Dashboards show currency selector and separate USD/EUR values, never add raw amounts across currencies. Later optional reporting FX uses timestamped source, rate, base/quote, direction and disclosure, not live conversion of historical issued documents. Subscription billing currency independent of invoice currency. Localization ready through message catalogs; English at launch, additional languages after translation and document font testing.

### FR-052 Credit notes and corrections

Create credit note referencing original issued invoice and affected items, reason, amount/tax breakdown, date and own sequence where needed. Validate against remaining creditable amounts and jurisdictional policy. Issue immutable snapshot and PDF, record allocation and audit, recalculate outstanding. A credit reduces receivable; refund is a separate payment transaction. Partial/full credit, overpayment treatment, refund allocation and void eligibility need approved accounting policy. Corrected reissue links previous document. Never rewrite original totals. Prevent duplicate/replayed correction requests.

## 11. Payments and receivables

### FR-060 Manual payments (P0)

On issued nonvoid invoice, authorized user records positive payment amount, currency, date, method (bank transfer/cash/card/other), optional reference and internal note; no card numbers or sensitive bank credentials. Validate remaining balance and concurrency; default reject overpayment pending approved policy. Transaction stores payment ledger + allocation + audit event; update derived settlement state. Partial payments supported; multiple installments; receipt for finalized payment. Corrections through reversal with reason and original reference, never deleting history. Race tests prevent two full payments exceeding balance. Paid invoices suppress reminders. Distinguish money recorded by seller from verified provider-confirmed collection; label source.

### FR-061 Online customer invoice payment (P2)

Separate merchant onboarding from platform subscription billing. Stripe Connect proposed; each eligible business profile maps to authorized merchant account. Verify supported countries, business model, fee/liability/refund/dispute ownership, KYC and legal approvals. Public client clicks Pay securely -> server creates hosted checkout using authoritative outstanding balance, currency, merchant account and invoice references -> provider processes -> verified webhook creates/reconciles payment record -> receipt and balance update. Never store PAN/CVC or trust redirect success. Use event ID dedupe, account ID validation, provider transaction unique constraints, idempotency keys, reconciliation and mismatch quarantine. Partial payment allowed only if policy approved. Concurrent payment/manual records can cause overpayment; flag and reconcile instead of discarding provider transactions. Handle failed/canceled/expired sessions, refunds, disputes, account disconnect and payout status separately. Do not promise immediate payout. No platform custody unless expressly approved.

## 12. User dashboard and reporting

### FR-070 Workspace dashboard

Layout: sidebar (Dashboard, Create Invoice, Invoices, AI, Clients, Catalog, Payments, Reports, Businesses, Team, Settings, Support), topbar with workspace/profile switcher, search, notifications, account and usage. Dashboard header date range, profile and currency; prominent prompt box and New Invoice CTA; four cards: issued net invoice amount, collected net cash, outstanding amount, overdue amount; recent invoices with status, overdue/due soon panel, collections trend, invoice status chart, top clients, activity timeline and onboarding checklist. Every card links to filtered details; show real SQL aggregates, skeleton/empty/error states, no mock production charts. Filter permissions and dates server-side; clarify metric basis and last refresh.

Metric definitions (proposed): issued amount = sum eligible issued gross totals minus issued credits under issue-date period; collected = finalized payments less reversals/refunds by payment event date; open balance = max(0, issued total − valid credits − net allocated payments) per invoice as of date; overdue = open positive balance with past due date, as of profile timezone. Separate outstanding as-of snapshot from date-window issuance/collection; do not call collections profit or GAAP revenue. Clearly label taxes included/excluded and credit timing. Drafts, voids and sample data excluded as appropriate. Display currency separately. Reconciliation tests ensure drilldowns match metrics.

### FR-071 Reporting

Basic overview and invoice/payment exports P0. P1: aging buckets current, 1–30, 31–60, 61–90, 90+ days; per-client balances, invoice register, tax breakdown by code/rate and period, collections and payment methods, profile-level comparison within same currency, invoice status and monthly trend. Reports support filters and export CSV/PDF with generated time, timezone, currency and permission scopes; large exports queue async and use expiring links. No unrestricted cross-tenant export. Advanced report access by plan. P2 AI insights are descriptive, grounded in calculated data, disclose assumptions; no autonomous financial advice or forecasts marketed as certain.

## 13. Subscription business model and entitlement engine

Source brief pricing is preserved. Limits not specified by client are proposals and must be approved. Build dynamic catalog; prices/entitlements versioned and mapped to Stripe price IDs; existing customers retain contracted terms or explicitly migrate.

| Feature | Starter | Professional | Business | Enterprise |
|---|---|---|---|---|
| Monthly USD | Free | $15 | $39 | Custom |
| Issued invoices per month | 5 | Unlimited* | Unlimited* | Contract |
| Business profiles | 1 | 1 proposed | 5 proposed | Contract |
| Active seats | 1 proposed | 1 proposed | 5 proposed | Contract |
| AI generations | 10/month proposed | 100/month proposed | 500/month proposed | Contract |
| Currencies | USD/EUR | USD/EUR | USD/EUR | Approved currencies |
| Templates | Basic | Branded | Branded | Custom contract |
| Reports | Basic summary | Dashboard analytics | Advanced | Contract |
| Support | Standard | Standard | Priority | Dedicated/SLA by contract |
| API/integrations | No | Optional later | Optional later | Contract, when delivered |

*Unlimited invoice issuance subject to published anti-abuse controls, not hidden arbitrary billing caps. AI generation is a distinct cost-controlled entitlement. Annual pricing, trials, coupons, regional subscription currency and tax treatment are not in the brief; optional extensions only after approval.

### FR-080 Entitlements

PlanVersion, feature keys, numeric limit/unlimited flag, usage period, overrides with reason/expiry, subscription status and effective dates. Check limits centrally for API, UI, worker and concurrent writes. Proposed invoice quota counts first successful issuance (manual or AI); drafts do not consume invoice allowance, voiding does not restore allowance; credit notes do not count proposed. Free usage resets on calendar month in UTC; paid AI usage follows subscription period; publish actual policy. Reserve quota under transaction and commit on issuance; provider calls use reserve/consume/release. Prevent race at 5th invoice. Downgrade never deletes historical data; if excess profiles/seats, require selection/disable creation and preserve authorized read/export. Do not silently hide legal records. Usage page shows current/limit, reset date and upgrade CTA.

### FR-081 Billing flow

Owner chooses plan -> server fetches approved price ID and creates Stripe Checkout -> user pays on hosted page -> signed webhook updates canonical subscription/entitlements -> app confirms server state -> customer portal manages payment method/invoices/cancellation. Verify webhook raw signature, dedupe events and reconcile out-of-order events against provider state. Handle incomplete/trialing/active/past_due/unpaid/canceled/paused statuses; proposed seven-day grace for past due subject to client policy, then read-only historical data/export and upgrade/recover CTA. Never derive premium access from client redirects. Upgrade timing/proration and downgrade effective date displayed before confirmation, with provider quote; cancel at period end by default, display effective date and restore if supported. SaaS billing invoices separate from user-generated documents and their tax data. Refund of platform fee is audited and restricted. Reconcile scheduled billing state with provider. Test mode and live separate credentials/database/webhook secrets. No card data stored.

### FR-082 Plan administration

Platform admin draft/publish/archive versioned plan and entitlement definitions; map actual provider price IDs; validate no negative limits and no unsupported advertised features; preview impact and effective date. Do not edit Stripe historical price or mutate existing invoices. Enterprise lead form and manually approved contract mapping; no arbitrary unaudited access grants. Coupons optional: code, percent/fixed, currency, applicability, dates, total/per-account usage; rely on approved provider promotion behavior and audit. Not a committed client requirement.

## 14. Notifications, reminders and customer success

### FR-090 Notification center

In-app events: invoice issued/sent/delivery failure, overdue, payment recorded/reversed, plan usage threshold/limit, subscription issue, invite, support replies, security alerts. Store per-user read state, workspace context, type, destination, createdAt and dedupe key. Unread badge, mark read/all, preferences, optional email for selected events, security/transactional notices where necessary. No confidential document details in push/marketing telemetry. Respect opt-out and applicable communication rules.

### FR-091 Reminders (P1)

Per-profile schedule rules (e.g., 3 days before due, on due, 7 days after; opt-in), timezone, enabled state, recipient and approved template. Manual send preview and confirm. Worker selects eligible issued outstanding invoices; never send for draft, paid, void, revoked consent/blocked recipient, or invalid email. Recheck current balance and permission/policy just before dispatch. Unique invoice/rule/scheduled-occurrence key prevents duplicate sends; retry transient errors and show history. Edits reschedule future occurrences, not sent history. Stop on full settlement. Avoid excessive reminders; rate cap and suppress repeated bounce. User can pause per invoice. Automated reminders roadmap scope.

### FR-092 Support and customer success (P1)

Ticket subject, category, priority, message, attachment with private scan/limits, status (open/in progress/waiting/resolved/closed), assignment, replies, notifications and audit. No exposing another user's ticket. Customer-success dashboard shows activation funnel, last activity, onboarding progress, plan usage, subscription status and support history, with purpose-limited access. Track outreach notes, assigned owner, next follow-up and outcome. No monitoring of invoice content by default. Sales pipeline: inbound enterprise inquiries, company/contact, consent source, stage (new/qualified/demo/proposal/won/lost), expected value/currency optional, notes/tasks, conversion to account/contract with audit. This is a proposed platform-operator CRM, not a source-brief feature; client may prefer external CRM integration.

## 15. Platform admin console

Admin UI uses separate layout, clear role indicators, MFA, read-only default access, date filters, server pagination, global search limited to allowed fields, actions with reasons and confirmation. Every mutation logged with actor, target, timestamp, request ID and redacted before/after values.

| Module | Functional requirements |
|---|---|
| Overview | Total users/workspaces, verified/active accounts, paid subscribers, plan mix, signup/activation trends, MRR/ARR estimates, churn, AI cost, delivery failures, open support, queue health; separate SaaS revenue from users' receivables |
| Users | Search/filter status, verification, created/last active, sessions revoke, suspend/reactivate with reason; never view passwords or reset to known password; trigger standard reset email |
| Workspaces | Metadata, member/profile counts, plan/version, usage, subscription state, suspension history, authorized overrides with expiry, audit; no default invoice content access |
| Plans/subscriptions | Version/publish catalog, provider mapping, subscription detail, billing history, authorized refunds, retries/reconciliation links, entitlement override review |
| AI | Request counts, latency, errors, token/cost per model, limits, rate policy, prompt version metadata, provider health; rotate secrets via secret manager, never display keys; audit config changes |
| Invoice operations | Aggregate counts, PDF/email job failures, retry through authorized workflow; restricted support access only; never freely edit customer-issued amounts or mark paid |
| Jobs/webhooks | Queue depth, failed/dead-letter jobs, event ID/source/status, redacted payload metadata, retry/replay with idempotency, audit, no raw secrets |
| Staff/roles | Invite, MFA policy, assign permission set, revoke access, emergency access, last-super-admin protection |
| Feature flags | Enable per environment/cohort/tenant, rollout percentage with deterministic cohort, expiry, kill switch; backend gate as well as UI |
| Templates/content | Version, preview, publish/unpublish invoice templates/help articles/marketing FAQ; sanitize rich text; old issued templates remain fixed |
| Notifications | Announcement draft/preview, segmentation with consent, scheduled publish, transactional email health and bounce handling; no unauthorized marketing blast |
| Support/sales/success | Scoped queue, assignments, SLAs if approved, pipeline, activation cohorts, notes and next actions |
| Reports/privacy | Export permitted platform metrics, data export/deletion requests, retention/legal hold workflow, audit and service status |
| Settings | Approved defaults, country enablement, currency registry, email configuration references, legal document versions, maintenance banners; high-risk changes require review |

Platform MRR = normalized recurring SaaS subscription value excluding taxes and one-off charges, by currency or disclosed FX basis. ARR = MRR × 12, not guaranteed future revenue. Define churn denominator, grace and cancellation handling. Never sum customer invoices as platform revenue. Build metric reconciliation against provider and test fixtures.

## 16. PostgreSQL data model

Use UUID/ULID IDs, `timestamptz` UTC for events, date columns for issue/due/supply dates, `numeric` for decimals, ISO currency codes, explicit enums/check constraints, created/updated timestamps, version for concurrent edits and soft archive where appropriate. Every tenant-bound table includes workspace_id (or a verifiable tenant-aware relation) and indexes. P0 tables created by migrations; later modules add migrations without rewriting history. This is a logical schema; Antigravity must implement and verify Prisma migrations and SQL constraints, not merely create diagrams.

| Entity/table | Key fields and relationships |
|---|---|
| users, accounts, sessions, verification | Auth library schema; unique normalized email, status, verification; provider IDs and secure token handling |
| user_preferences | user_id, locale, timezone, notification settings |
| workspaces | id, name, owner_user_id, status, locale, timezone, default_currency, archived_at |
| memberships | workspace_id, user_id, role, status; unique pair |
| member_profile_access | workspace_id, membership_id, profile_id, permission scope; unique pair |
| invitations | workspace_id, email, role, token_hash, expiry, status, invited_by |
| business_profiles | workspace_id, legal details, country, tax IDs, defaults, branding, payment instructions, archive |
| client_records / client_contacts | workspace_id, client_id, name, addresses, tax IDs, defaults, status, contact emails |
| catalog_items | workspace_id, optional profile_id, title, unit, price_decimal, currency, tax_code_id, status |
| tax_codes / tax_rates | workspace_id/profile_id, jurisdiction, label, rate_decimal, mode, legal note, effective dates, active |
| invoice_sequences | workspace_id, profile_id, series, next_number, version; unique profile/series |
| invoices | workspace_id, profile_id, client_id, number nullable until issued, series, currency, dates, document_state, template_version_id, totals, snapshots, calculation_policy_version, version, issued_at, archive |
| invoice_items | workspace_id, invoice_id, order, description, quantity, unit, unit_price, discount, net, tax, gross, tax snapshot |
| invoice_tax_breakdowns | workspace_id, invoice_id, rate/code snapshot, taxable_base, amount |
| invoice_versions | workspace_id, invoice_id, version, immutable snapshot/hash, created_by, reason |
| invoice_events | workspace_id, invoice_id, event_type, actor, safe metadata, occurred_at |
| document_files | workspace_id, invoice_id or credit_note_id, object_key, sha256, mime, size, template_version, status |
| share_tokens | workspace_id, invoice_id, token_hash unique, scope, expires_at, revoked_at, last_accessed |
| delivery_attempts | workspace_id, invoice_id, channel, recipient encrypted/restricted where appropriate, provider_id, status, dedupe_key, timestamps |
| payments | workspace_id, profile_id, amount, currency, source/method, status, provider_account/transaction_id, occurred_at, reversal_of, reference |
| payment_allocations | workspace_id, payment_id, invoice_id, amount, currency; unique/deduped allocation command |
| credit_notes / credit_note_items / credit_allocations | workspace_id, original_invoice_id, profile_id, sequence, amounts, reason, snapshots and issue status |
| templates / template_versions | tenant-owned or global scoped, config, version, status, approved assets |
| ai_sessions / ai_messages | workspace_id, user_id, draft_id optional, redacted or retained content under policy, timestamps |
| ai_generations | workspace_id, request_id, prompt_version, provider/model, status, tokens, cost estimate, latency, error_code |
| plans / plan_versions / plan_prices | slug, status, version, features, currency, interval, provider_price_id, effective dates |
| plan_entitlements | plan_version_id, feature_key, limit, enabled, reset_policy |
| subscriptions | workspace_id, plan_version_id, provider_customer/subscription_id, state, period_start/end, cancellation |
| entitlement_overrides | workspace_id, feature_key, approved limit, reason, actor, expiry |
| usage_buckets / usage_events | workspace_id, feature, period, reserved/consumed, request_id unique per feature, status |
| subscription_events | workspace_id, provider_event_id, type, state, timestamp |
| merchant_connections | workspace_id/profile_id, provider_account_id, status, capabilities; P2 |
| reminder_rules / reminder_runs | workspace_id, profile/invoice references, schedule, timezone, status, occurrence unique |
| notifications / notification_preferences | workspace_id, user_id, type, destination, read_at, dedupe_key |
| audit_logs | workspace_id nullable for platform, actor, action, object, redacted before/after, correlation_id, timestamp |
| staff_roles / staff_members | platform-only permission sets, status, MFA enforcement |
| webhook_events | provider, account_scope, external_event_id unique per scope, received/processed status, protected payload if necessary, attempts |
| outbox_events / job_records | workspace_id optional, event type, payload ref, state, dedupe_key, attempts, timestamps |
| idempotency_keys | workspace_id, actor scope, operation, key, request hash, result reference, expiry |
| support_tickets / ticket_messages | workspace_id, user_id, assigned_staff, status, messages, private attachments |
| sales_leads / success_tasks | platform scoped, contact, stage/owner, consent, follow-up and activity |
| feature_flags / app_config | key, scope, safe config value, version, active and audit |
| privacy_requests / legal_acceptances | user/workspace, type, status, retention hold, document version, timestamps |
| api_keys / outbound_webhooks / webhook_deliveries | workspace_id, hashed key/scopes, destination, secret reference, retry; P2 |

Index examples: invoices(workspace_id, profile_id, issued_at), (workspace_id, client_id), (workspace_id, due_date), unique(workspace_id, profile_id, series, number) where number not null; payment allocations(invoice_id); memberships(user_id, workspace_id); events(workspace_id, created_at); webhooks(provider, account_scope, external_event_id); usage_buckets(workspace_id, feature, period_start); shares(token_hash); catalog/client normalized search indexes. Add check constraints for amount and currency consistency, FK delete restrictions on issued records and legal snapshots, scoped FK references to avoid tenant mixing. Use cursor pagination for large lists; explain indexes with representative dataset. Ensure no sensitive data in database migration seeds. Use transactional outbox to bridge database and queue. Store raw provider events only when necessary with retention and restricted access.

## 17. API and service contracts

Use `/api/v1` for explicit JSON APIs and server actions for appropriate same-origin form mutations; both call identical services. Auth library routes separate. Every endpoint validates schema, auth, membership, permissions, entitlement and object ownership; no client-trusted totals. Return typed errors: `{error: {code, message, fieldErrors?, requestId}}`, no stack trace. 400/422 invalid input, 401 unauthenticated, 403 or scoped 404 forbidden, 409 conflicts/idempotency, 429 quota/rate with retry info, 5xx sanitized. Serialize money as strings; dates ISO. Paginated responses include cursor/limit and appropriate filters. Idempotency-Key for issue/payment/send/checkout/credit and retry-sensitive mutations. Match stored request hash or reject conflicting reuse. Server actions enforce same checks, not just middleware.

| Method/path (relative to /api/v1) | Action |
|---|---|
| GET/POST `/workspaces`; GET/PATCH `/workspaces/:w` | List/create/read/update allowed workspace |
| POST `/workspaces/:w/transfer`, `/archive` | Ownership transfer/archive request |
| GET/POST `/workspaces/:w/members`, `/invitations`; PATCH/DELETE membership | Team management |
| GET/POST `/workspaces/:w/profiles`; GET/PATCH/DELETE `.../profiles/:id` | Profile CRUD/archive |
| GET/POST `.../clients`; GET/PATCH/DELETE `.../clients/:id` | Client CRUD/archive |
| GET/POST `.../catalog`; GET/PATCH/DELETE `.../catalog/:id` | Catalog CRUD/archive |
| GET/POST `.../tax-codes`; PATCH `.../tax-codes/:id` | Tax configuration |
| GET/POST `.../invoices`; GET/PATCH/DELETE `.../invoices/:id` | List/create/read/update/delete draft |
| POST `.../invoices/:id/calculate`, `/issue`, `/duplicate`, `/void` | Calculate preview, issue, duplicate, allowed void |
| GET `.../invoices/:id/pdf`, `/events`; POST `/send`, `/share`; DELETE `/share/:id` | Document lifecycle, delivery, secure links |
| POST `.../invoices/:id/payments`; GET `.../payments`; POST `.../payments/:id/reverse` | Record/list/reverse payment |
| GET/POST `.../credit-notes`; POST `.../credit-notes/:id/issue` | Credit corrections |
| POST `.../ai/generate`, `/ai/revise`; GET/DELETE `.../ai/sessions/:id` | Validated AI draft proposal and session |
| GET `.../dashboard`, `/reports/:type`; POST `/exports`; GET `/exports/:id` | Real scoped aggregate/export |
| GET `.../billing`, `/usage`; POST `/billing/checkout`, `/billing/portal` | Entitlements and subscription flows |
| GET `/plans` | Published public plan catalog |
| GET/PATCH `.../notifications`, `/notification-preferences` | Notification center |
| GET/POST/PATCH `.../reminders` | Reminder rules and runs |
| GET/POST `.../support/tickets`; POST `/tickets/:id/replies` | Support |
| GET `/public/invoices/:token`; GET `/public/invoices/:token/pdf`; POST `/public/invoices/:token/checkout` | Token-scoped portal; payment P2 |
| POST `/webhooks/stripe-billing`, `/webhooks/stripe-connect`, `/webhooks/email` | Provider signature verification, dedupe and dispatch |
| GET `/admin/{users,workspaces,subscriptions,metrics,ai,jobs,audit}` | Role-scoped platform operations |
| POST/PATCH `/admin/{plans,staff,flags,settings,...}` | Audited platform mutation; define each explicit schema |

`...` denotes `/workspaces/:w`. API access for third parties is P2 with hashed scoped keys, rotation, rate limits, versioning, documented OpenAPI, and signed outgoing webhooks; internal APIs exist P0. Do not implement generic arbitrary model CRUD or user-controlled SQL. Define route-by-route permission and integration tests.

## 18. Design system and UX requirements

Professional financial SaaS, minimal and premium, not an AI-themed visual overload. Proposed design: neutral white/off-white backgrounds, dark slate typography, restrained indigo/blue accent, consistent accessible success/warning/error statuses, fine borders, 8-point spacing grid, restrained radius and shadow. Typography Inter or approved font. Client brand assets override proposal. Dashboard clarity over excessive gradients/glassmorphism/3D. Dark mode optional P1 with tested document preview always correct. Marketing can use subtle motion and illustrative Three.js only if lightweight, lazy-loaded, nonblocking and reduced-motion friendly. Do not fake functional dashboards in marketing screenshots without labeling demo.

Responsive desktop/tablet/mobile: 1440, 1024, 768, 390 and 320px test widths; collapsible sidebar, accessible mobile drawer, no horizontal overflow except intentional tables, mobile-friendly cards/forms, keyboard navigation, focus management, semantic markup, accessible charts with text/table alternative, clear field errors, WCAG 2.2 AA target. All components have loading, empty, error, success, disabled and unauthorized states. Tables support pagination/filter reset and export status. Destructive actions confirm context; clear toast plus durable status; no buttons that only log to console. Use typed component variants and shared tokens. Respect reduced motion and high contrast. Provide screenshot review and actual browser interactions at each phase.

## 19. Security, privacy and compliance

- Threat model: cross-tenant IDOR/BOLA, privilege escalation, invoice share-token leaks, XSS, CSRF, SQL injection, malicious upload, credential stuffing, webhook spoof/replay, prompt injection, subscription bypass, race conditions, data leakage in logs, financial tampering. Document controls and automated negative tests.
- TLS, secure cookies, CSRF/origin controls, input/output encoding, CSP/security headers, safe upload MIME/size/content validation, private bucket, short-lived signed URLs, secret manager, dependency scanning and patching. Use parameterized ORM queries; never interpolate raw user values. No PII or payment details in error tracking. Enforce data scopes on caches, background workers, object storage keys, exports and all admin access.
- Encrypt storage/backups via infrastructure; selective field encryption for high-risk data with managed rotation if appropriate. No card data; hosted payment collection. Audit logs append-only for application roles, retention/monitoring. Require recent auth and MFA for sensitive staff actions. Rate limits by account/workspace/IP as appropriate with shared Redis and abuse monitoring.
- Data protection: define controller/processor roles, privacy notices, lawful basis, DPA/subprocessors, international transfers, regional storage choice, retention by record type, export/access/correction/deletion workflows, legal holds for invoices, breach response and vendor review. No promise of GDPR certification; legal review required. Minimize PII transmitted to AI, use approved processing/retention terms and configurable provider region where available. Separate marketing consent from account necessity.
- US/EU tax and invoice compliance: maintain jurisdiction matrix with approved fields, numbering, corrections, tax treatment, retention, local structured e-invoicing requirements and launch country availability. PDF not automatically equivalent to mandated electronic invoice. Obtain qualified review before launch; platform subscription taxes are separate from user invoice taxes.
- Backups: encrypted automatic DB backups and point-in-time recovery if supported, private object storage versioning, quarterly restore drills; proposed RPO 24h maximum (prefer 15 min with PITR) and RTO 4h, confirm provider and client requirements. Never use production PII in development fixtures.

## 20. Nonfunctional requirements and observability

Proposed engineering targets, subject to load tests and infrastructure agreement: 99.9% monthly availability excluding agreed maintenance; ordinary authenticated reads p95 <500ms at representative load, non-provider mutations p95 <800ms, first useful public content LCP <2.5s at p75 on target mobile connection, AI p95 <15s, PDF generation p95 <10s for standard 1–5 page invoices, email job dispatch p95 <60s excluding external delivery. Benchmark with realistic dataset (e.g. 1,000 workspaces, 100k invoices, 50 concurrent active sessions) rather than claiming achieved performance. Pagination and query indexes; avoid N+1 and huge exports; stream/queue large jobs; debounce editor saves; no blocking 3D on public landing. Keep tenant data no-store or strictly tenant-keyed.

Structured redacted logs with request ID, tracing, error reporting, health/readiness checks, metrics (API p95, error rate, DB pool, queue lag, failed jobs, webhook delay, AI latency/cost, PDF/email failures, subscription mismatches), dashboards and alerts. Worker retries with exponential backoff/jitter and dead-letter state; only safe idempotent replay. Outbox poller recovery for publish failures. Incident runbooks for database/AI/email/Stripe outage, queue saturation and security incidents. Graceful degradation: manual invoice works if AI down; PDF/email queued with visible status; billing webhook delayed shows pending not paid; no false success.

## 21. Development phases and acceptance gates

Do not generate the entire product in one agent pass. Each phase requires planning, implementation, tests, real browser verification, migration validation, documentation and a clear completion report. Do not move incomplete functionality to `done`. Use P0/P1/P2 labels and client approval gates; dates and estimates intentionally not fabricated.

| Phase | Deliverables | Exit criteria |
|---|---|---|
| 0: Discovery and architecture | Confirm MVP, jurisdiction, currency, plans/limits, branding, payment/AI vendors, legal policy; ADRs, route/permission maps, calculation policy | Assumptions tracked, explicit launch gates, approved architecture or documented provisional decisions |
| 1: Repository and infrastructure | Next.js monorepo, Tailwind/shadcn, PostgreSQL/Prisma, Redis/worker, env validation, Docker Compose, CI, Storybook/Vite, base layouts | Clean install/build/typecheck/lint, migration and seed on empty local DB, smoke tests, no committed secrets |
| 2: Auth and tenancy | Auth lifecycle, workspace setup, owner role, onboarding, tenant services and profile permissions foundation | Signup/login/reset/verify tests, tenant A cannot read/mutate/download tenant B, onboarding repeat safe, staff access separate |
| 3: Public site and app design | Marketing routes, pricing from DB, responsive dashboard shell, component states, navigation, legal placeholders clearly labeled | Browser desktop/mobile, keyboard checks, links/buttons work; no fictional claims; private routes noindex |
| 4: Profiles, clients, catalog, taxes | Full scoped CRUD, defaults, logo storage, archive, search/filter and tax config | Persistence after reload, valid relationships, referenced archives safe, profile/tenant access tests |
| 5: Manual invoice engine | Draft/editor, exact calculations, snapshots, sequence, issue state, lists/details, duplicate, corrections as legally required | Golden financial tests, concurrency/quotas, immutable issued records, draft conflict handling, audit and real DB verification |
| 6: AI generation | Provider adapter, schema, conversational clarification, quotas/cost controls, save/revise draft | Prompt-to-draft e2e, no invented tax or totals, provider errors and malicious prompts tested, manual path independent |
| 7: PDF, email, secure portal | Template render, storage, outbox/worker, email provider, token sharing/revoke, delivery history | Multi-page PDF visually reviewed; public isolation, revoke/expiry and retries tested; no duplicate emails on replay |
| 8: Receivables and dashboard | Manual payment/reversal, receipts, status/overdue, scoped KPIs and reports/exports | Partial/full/reversal and concurrency tests; currency-separated reconciliation; filters and drilldowns correct |
| 9: Subscription billing | Plan versions, usage enforcement, Stripe Checkout/Portal, signed events, upgrade/downgrade/cancel/reconciliation | Test-mode real integration, duplicate/out-of-order events, quota race, redirect cannot unlock paid plan, downgrade preserves history |
| 10: Platform admin | Staff MFA/RBAC, user/workspace/plan/AI/jobs/webhook/audit views, admin mutations, privacy workflow | Least privilege, redacted logs, no default tenant data access, auditable actions, real metrics |
| 11: P0 launch hardening | End-to-end suite, accessibility, load/security scans, backup restore, monitoring, approved policies, staging/prod runbook | All P0 gates pass; jurisdiction/merchant/privacy approvals; no critical/high unresolved security issues; working external credentials or feature disabled |
| 12: Commercial P1 | Business team roles, multiple profiles, branded templates, advanced reports, reminders, support and proposed sales/customer-success | Paid features actually delivered before sale; team isolation, quotas, reminder idempotency, advanced report reconciliation |
| 13: P2 integrations and scale | Merchant Connect, quotes/recurring, public API/webhooks, accounting integrations, localization/e-invoicing by approved locale, AI insights | Provider approvals, sandbox and reconciliation tests, documented API security, country review and regression suite |

Business/Enterprise marketing must not claim unimplemented tier capabilities. If the client wants full Business tier from day one, Phase 12 becomes a launch gate, not an optional deferred task. Similarly, corrections and specific fiscal features become P0 where required.

## 22. Quality assurance and acceptance test catalogue

| Test ID | Scenario | Required result |
|---|---|---|
| AUTH-01 | Register, verify, login, reset, revoke session | Protected data accessible only with valid verified session; reset token single-use |
| TEN-01 | Change workspace/object ID in URL/API | No cross-tenant read/write/download/export; scoped 404/403 |
| TEN-02 | Member attempts owner/admin operation | Deny; no mutation; auditable where appropriate |
| FIN-01 | 10 × 120, discount 10%, tax 8%, partial 400 | Total 1166.40, balance 766.40, exact decimals |
| FIN-02 | Inclusive EUR 120 at 20%, fractional quantities, residual cents | Exact reconciliation with approved rounding |
| FIN-03 | Two concurrent issue requests, same draft or same numbering series | One issue per draft, unique sequence, quota counted once |
| FIN-04 | Change client/profile/catalog after issue | Historical invoice/PDF snapshot unchanged |
| FIN-05 | Attempt edit/delete paid or issued document | Denied; correction workflow available where eligible |
| AI-01 | Known client and clear prompt | Valid editable draft; no auto-send/issue |
| AI-02 | Ambiguous client/tax/currency; malicious embedded instructions | Clarification, no invented values or external action |
| AI-03 | Timeout/invalid output/retry | Safe error, no duplicate quota/invoice; manual works |
| DOC-01 | Long descriptions, 100 items, A4/Letter, Unicode | Legible multi-page PDF with correct totals |
| DOC-02 | Expired/revoked/guessed share token | No document access; no data leak |
| EMAIL-01 | Job retry, duplicate/out-of-order webhook, bounce | Idempotent sends, correct status, visible failure |
| PAY-01 | Partial/full manual payment and reversal | Correct derived states and audit |
| PAY-02 | Two simultaneous payments; mismatched currency | Correct balance invariant, reject/quarantine according to policy |
| SUB-01 | Starter sixth issuance, two concurrent fifth attempts | Server enforces quota atomically |
| SUB-02 | Checkout redirect without valid webhook | No paid entitlement granted |
| SUB-03 | Duplicate/reordered subscription events, cancellation/downgrade | Canonical state reconciles, history retained |
| REPORT-01 | USD and EUR mixed dataset; date/profile filters | Separate currencies, totals match underlying invoices/payments |
| ADMIN-01 | Support user tries financial mutation or document access | Denied unless narrowly approved; audit created |
| OPS-01 | Redis/provider outage, worker restart, retry outbox | Durable recovery, no duplicate side effects, clear states |
| PRIV-01 | Export and deletion request with retention hold | Scoped export, documented hold, no illegal deletion or leak |
| UX-01 | Mobile 320/390, tablet, desktop, keyboard/screen reader | No unintended overflow; accessible navigation and forms |
| SEC-01 | XSS, CSRF, unsafe upload, webhook spoof, rate abuse | Blocked, safe error, redacted monitoring |

Unit tests for domain rules; integration tests use real disposable PostgreSQL/Redis, migrations and fixtures; API authorization matrix; provider test-mode contract tests; Playwright end-to-end from registration to invoice issue/send/payment/subscription; screenshot visual regression, accessibility scan plus manual keyboard review; load and security checks. Do not weaken assertions just to pass. Seed explicit demo workspace in development only. Verify clean DB migration and upgrade from previous schema. Record actual test results, not assumed counts.

## 23. Environments, deployment and configuration

Local Docker Compose: PostgreSQL, Redis, local mail capture/object storage or sandbox alternatives. Development, staging and production isolated by database, bucket, credentials, Stripe mode and domains. Web and durable worker deployed as separate services, managed PostgreSQL with TLS and connection pooling sized to workload, managed Redis with persistence as needed. Deploy via Docker on approved hosting or Next-compatible web service plus dedicated worker. HTTPS/custom domain, secret injection, migrations as controlled release job, health checks, rolling deployment, rollback plan. Never apply destructive migrations automatically to production. Use backward-compatible expand/migrate/contract for changes. Configure SPF/DKIM/DMARC and verified transactional sender. Publish privacy/terms and country availability after approval.

Example `.env.example` keys (placeholders only):

```dotenv
NODE_ENV=development
APP_URL=http://localhost:3000
DATABASE_URL=
DIRECT_DATABASE_URL=
REDIS_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
AI_PROVIDER=
OPENAI_API_KEY=
GOOGLE_GENERATIVE_AI_API_KEY=
STRIPE_SECRET_KEY=
STRIPE_BILLING_WEBHOOK_SECRET=
STRIPE_CONNECT_WEBHOOK_SECRET=
RESEND_API_KEY=
EMAIL_FROM=
EMAIL_WEBHOOK_SECRET=
S3_ENDPOINT=
S3_REGION=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
SENTRY_DSN=
OTEL_EXPORTER_OTLP_ENDPOINT=
```

Validate env at startup by enabled feature; optional providers do not crash unrelated features; production required settings fail closed. Do not expose secrets to client. Build scripts: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm build`, `pnpm test:e2e`. Document exact dev/start/worker/migrate/seed commands actually implemented. CI runs lint/typecheck/unit/integration/build/e2e against staging test resources; require approval for production deploy. Runbook includes backup/restore, secret rotation, provider webhook setup, job retry, admin onboarding and incident response.

## 24. Google Antigravity execution contract

Use this document as `docs/PRD.md`. The following is the master implementation instruction to provide to the coding agent. Keep the repository as the source of truth; do not assume a codebase already exists.

> Act as a senior SaaS product architect, full-stack engineer, database engineer, UI/UX designer, QA engineer and security reviewer. Build PromptToInvoice using this PRD. Inspect the repository and installed dependency versions before changing code. If empty, initialize Phase 1; if existing, audit and preserve working behavior. Create a phase-by-phase implementation plan with requirements IDs, file changes, schema/migrations, API permissions, tests, and risks. Implement only the selected phase and dependencies. Use Next.js App Router with its native bundler, TypeScript strict, PostgreSQL/Prisma, approved stack, and Vite only for isolated tooling. Use real database persistence and domain services. Financial calculations must be deterministic, AI produces validated drafts only, issued records are immutable, every workspace query is tenant-scoped, and billing webhooks are verified and idempotent. Never hardcode production data, keys, prices, analytics or fake success. Development mocks and fixtures must be explicitly isolated and labeled. Keep unreleased features disabled. Never silently replace tests, suppress errors, skip migrations, or claim completion without evidence. Use browser verification to test actual user flows at desktop and mobile widths and inspect console/network errors. Record all assumptions, unresolved blockers, actual test commands and results, screenshots or walkthrough evidence, and remaining tasks. Do not deploy to production, send real emails, initiate real payments, rotate secrets, or run destructive database changes without explicit authorization. Continue phase by phase only after documented exit criteria are satisfied or the product owner explicitly approves exceptions.

### Required deliverables per phase

1. Updated `docs/implementation-status.md` with requirement ID, status (`NOT_STARTED`, `IN_PROGRESS`, `IMPLEMENTED_UNVERIFIED`, `VERIFIED`, `BLOCKED`), evidence and blocker.
2. Implementation plan and architectural decisions, actual source code, Prisma migration files and development seed if relevant.
3. Typed service/API schemas and authorization matrix, complete responsive UI states, no inert controls or simulated production success.
4. Test files, test command output and browser screenshots/walkthrough; list any tests not run and why.
5. Updated README, environment setup, migration/deployment notes and security considerations. Git checkpoint with meaningful commits; no secret or PII committed.

### Final definition of done

A feature is verified only when backend persistence, validation, permissions, entitlement checks, UI interaction, audit/observability where applicable, error states and automated tests are working. A screenshot or generated page alone is not evidence of a functional feature. A payment/email integration without credentials is `BLOCKED` or verified only in sandbox; report this precisely. Production readiness requires actual provider setup, legal approvals, operational review, load/security evidence and user acceptance, not an agent's statement.

## 25. Client decisions required before fixed scope/quotation

- Exact countries at launch (US plus which European countries), entity/merchant country, languages, legal invoice/tax/e-invoicing requirements and retention/correction rules.
- Whether full Business/Enterprise functionality, online customer payments, recurring invoices, quotes, reminders, API, accounting integrations and sales/customer success CRM must launch now or later.
- Confirm plans, free AI access and generation quotas, seats/profile limits, annual billing, trials, coupons, downgrade/grace/refund policies and enterprise contractual limits.
- Decide AI provider/model/data terms, prompt retention, cost budget, payment/email/storage infrastructure accounts and branding assets. Stripe Connect availability/merchant onboarding/fees/liability model are not yet confirmed.
- Confirm invoice numbering and rounding policy by jurisdiction, discount and inclusive-tax rules, overpayment/refund treatment, payment instructions, online payment support and correction workflow.
- Confirm administrator permissions, support workflow, legal notices, security/backup targets, monitoring ownership and acceptance criteria. The suggested stack and P0/P1/P2 split are architectural/product recommendations, not established client decisions.

## 26. Implementation references

Consult official documentation and verify installed versions as implementation proceeds:

- Next.js App Router: https://nextjs.org/docs/app
- Next.js Turbopack: https://nextjs.org/docs/app/api-reference/turbopack
- Better Auth organization access control: https://better-auth.com/docs/plugins/organization
- AI SDK structured data: https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data
- Stripe Billing: https://docs.stripe.com/billing
- Stripe Connect: https://docs.stripe.com/connect
- Stripe webhooks: https://docs.stripe.com/webhooks
- European Commission VAT invoicing: https://taxation-customs.ec.europa.eu/taxation/vat/vat-businesses/invoicing_en
- European Commission GDPR obligations: https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/obligations_en
- Google Antigravity verification and guardrails: https://antigravity.google/docs/learn/verification-and-guardrails

**End of PRD.** This is a proposed engineering specification based on the client's overview, not a claim that the software is already implemented or legally certified.
