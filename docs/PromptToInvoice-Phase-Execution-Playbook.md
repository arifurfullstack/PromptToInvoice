# PromptToInvoice — Master Phase-by-Phase Implementation Playbook

**Version:** 1.0 · 4 December 2026  
**Audience:** Google Antigravity coding agent, product owner, engineering and QA team  
**Repository destination:** `docs/PHASE-EXECUTION-PLAYBOOK.md`  
**Status:** Phase 0 and Phase 1 reported complete; Phase 2–13 remain to be verified.  
**Source:** Client's October 2026 PromptToInvoice project overview, the previously supplied Master PRD, and the agent's Phase 0–1 completion report. The full original Master PRD is reproduced unchanged in Appendix A for standalone use.

> This is an execution specification, not a statement that the product is already implemented. The agent must inspect the real repository and actual environment. Do not confuse a proposed requirement, a database table, a placeholder page, a mock, or an agent report with a verified feature.

## 1. How to use this file

Copy this single Markdown file into the existing PromptToInvoice repository. Keep the original `docs/PRD.md`, `docs/architecture.md`, `docs/permissions.md`, `docs/calculation-policy.md`, `docs/decisions.md`, `docs/api.md` and `docs/implementation-status.md`. If the original PRD is missing, Appendix A provides its full contents. Do not overwrite newer approved decisions without review.

### 1.1 Master instruction to Antigravity (paste once)

```text
You are the lead product architect, senior Next.js full-stack engineer, PostgreSQL/Prisma engineer, financial-domain engineer, UI/UX designer, security engineer, DevOps engineer and QA lead for PromptToInvoice.

Read docs/PHASE-EXECUTION-PLAYBOOK.md in full, including Appendix A, and read the existing PRD, decisions, architecture, permissions, calculation policy, API contracts, implementation-status, migrations, tests and source code. Inspect Git status and repository history. The original client overview and approved decisions govern commercial scope; the PRD and this playbook govern engineering implementation. Record any conflicts rather than silently changing the product.

Phase 0 and Phase 1 were reported complete. Verify their baseline non-destructively; do not reinitialize the repository or recreate the database. Resume the earliest phase that is not verified, normally Phase 2. If a phase was partly completed since the report, preserve and audit that work first. Execute each phase sequentially, following its deliverables, routes, business rules, permissions, database, negative tests and acceptance gates. Do not blindly rebuild existing working features.

Use the existing PostgreSQL database through secure environment variables and Prisma. Never hardcode or print credentials. Use isolated testing resources for destructive tests. Do not reset, truncate, drop, delete or overwrite live records, run unsafe migrations, send actual customer communications, charge real cards or deploy to production without explicit approval. Real provider verification must use authorized sandbox resources until production approval. Report missing provider credentials or dependencies accurately.

For every feature, complete the UI, server-side validation, permissions, entitlement checks, domain logic, persistence, error states, audits where relevant, and tests. Never claim completion because a page renders or a mock succeeds. Use actual browser interactions, not screenshots alone. Maintain the source of truth in the database and deterministic financial engine. AI only proposes validated drafts and never issues or sends documents, selects taxes as legal advice, or moves money.

Before each phase, write an implementation plan and map every requirement to code, UI, migrations, test IDs and expected results. Implement in small reviewable commits. Run relevant tests and a regression suite. Update docs/implementation-status.md, decisions, API docs, runbook and evidence. Checkpoint the phase in Git. Continue automatically to the next approved phase only when its prerequisite gates are genuinely met. Pause only the affected work for material scope/legal decisions, unavailable secrets, risky live changes, external charges, irreversible actions or production approval. Continue independent safe work and record blocked items; never mark them verified. Do not silently skip a failed gate or weaken a test.

At the end of each phase produce the report specified in Section 5. Complete Phase 2 through Phase 13 subject to source scope, feature flags and approval gates. Do not sell or advertise unreleased functionality. Before calling the system production-ready, prove all mandatory launch gates and obtain the required human approvals.
```

### 1.2 Resume command for subsequent agent sessions

```text
Read docs/PHASE-EXECUTION-PLAYBOOK.md and docs/implementation-status.md. Inspect the current Git checkpoint and actual tests. Resume the earliest unfinished requirement in the current phase. Preserve verified work, use live PostgreSQL securely, and complete all phase acceptance gates. If the phase is verified, checkpoint and proceed to the next approved phase. Report evidence and blockers, not assumptions.
```

## 2. Client scope and traceability

The client wants a cloud SaaS that converts a plain-language description of work into a professional ready-to-send invoice, with a complete invoice lifecycle, reusable business/client information and business visibility. It targets freelancers, consultants, small service firms and micro-businesses in the United States and Europe first, with USD/EUR and subscription plans. The product is not a full accounting suite. It must be useful without accounting expertise and reduce repetitive data entry without sacrificing accuracy.

Use these IDs to trace the original brief. `CLIENT` means explicitly supported by the brief; `ENGINEERING` means a necessary implementation or safety decision; `PROPOSED` means expansion or specific product choices requiring approval; `ROADMAP` means stated future direction, not automatically a launch feature. The Master PRD in Appendix A retains its own FR IDs and P0/P1/P2 classifications.

| ID | Source requirement | Phase / PRD mapping | Proof of delivery |
|---|---|---|---|
| C-01 | Natural-language AI invoice creation with items, tax, terms and currency | 5–6, FR-030–032, FR-040–041, FR-050 | Prompt creates editable, validated draft; confirmed taxes and exact server totals |
| C-02 | Cloud-based secure user accounts | 1–2, 10–11, FR-002, FR-010 | Verified registration/session lifecycle and isolation tests |
| C-03 | Full invoice creation, editing, tracking and organization | 5, 7–8, FR-030–035, FR-060 | Persisted draft, issue, document, delivery and payment histories |
| C-04 | Reusable business profiles, branding, tax details | 4, 7, 12, FR-011, FR-034, FR-050 | Profile defaults; immutable historical document; entitled multiple profiles |
| C-05 | Reusable client data | 4, FR-020 | Client CRUD, history and reuse in editor/AI |
| C-06 | Dashboard and billing activity visibility | 8, 12, FR-070–071 | Reconciled issued, collected, open and overdue metrics |
| C-07 | USD/EUR, US/Europe-first readiness | 4–5, 8, 11, 13, FR-050–051 | Currency-safe storage and reporting; validated launch-country rules |
| C-08 | Free Starter: 5 invoices/month, 1 profile, USD/EUR | 5, 9, FR-080–082 | Transactional fifth/sixth issuance tests and published catalog |
| C-09 | Professional $15/month: unlimited invoices, AI, branded templates, analytics | 6–9, 12 | Verified entitlements, no artificial invoice count limit, actual branding and analytics before sale |
| C-10 | Business $39/month: multiple profiles, team seats, priority support, advanced reporting | 2, 4, 9, 12 | Role/profile scope, paid profile/seat controls, support and reports before sale |
| C-11 | Enterprise custom: API, integrations, SLA, dedicated onboarding | 10, 12–13 | Contract-specific approved entitlements, actual integrations and support capability |
| C-12 | Secure business, client and financial data | All phases, especially 2, 10–11 | Threat model, tenant tests, access controls, retention and recovery evidence |
| C-13 | Future payment/banking/accounting integration | 13, FR-061 | Approved sandbox integration, verified settlement/reconciliation |
| C-14 | Future smart reminders and cash-flow/reporting intelligence | 12–13, FR-091, FR-071 | Idempotent reminder runs, grounded metrics and clear assumptions |
| C-15 | Future geographic, currency, language and tax-format expansion | 13, FR-050–051 | Country-by-country validated availability; never blanket compliance claims |

**Scope discipline:** The client brief does not specify exact countries within Europe, statutory tax logic, vendor choice, annual pricing, trials, coupons, AI quotas, exact team seat limits, exact profile limits beyond Starter, detailed internal CRM, or correction policy. These are not automatically approved just because they appear in an engineering specification. Record proposed values in `docs/decisions.md` with decision owner and status. Keep high-risk and optional features disabled until approval. Support safe manual invoice and payment tracking before optional automation. The brief's claim about competing products is positioning, not verified market research; do not repeat it as an absolute factual marketing claim.

### 2.1 Launch classification and dependency corrections

- Phase 11 is an engineering hardening checkpoint, not unconditional permission to launch. The Professional plan's branded templates must actually be functional before that plan is sold. The Business plan requires delivered multiple profiles, team seats, priority support and advanced reporting; if these arrive in Phase 12, launch that tier only after Phase 12. Enterprise requires the agreed API, integrations, onboarding and SLA before it can be represented as delivered.
- Phase 2 establishes role and membership foundations and owner onboarding; Phase 12 expands full commercial team UI, profile scope and invites. If the current implementation already delivers part of Phase 12, verify it instead of duplicating it. Phase 2 onboarding can capture minimum profile fields; Phase 4 implements full profile management. Registration can provision Starter before Phase 9; Phase 9 implements the full subscription lifecycle.
- Phase 5 must enforce Starter issuance quota before Phase 9 and include credit corrections before launch wherever legally required. Phase 7 may implement the base branded template required for Professional earlier than Phase 12. Phase 10 implements foundational admin; Phase 12 extends support/sales/customer success. Phase 13 merchant integration is separate from SaaS subscription payment in Phase 9.
- Any necessary launch requirement that appears in a later phase must be moved forward as a documented dependency or kept as a release gate. No unimplemented features shown as available, no deceptive paid plan labels, no production launch on unresolved security/legal/provider blockers.

## 3. Current baseline and repository safety

### Phase 0 — Discovery & Architecture (reported complete)

Agent reported `docs/PRD.md`, `architecture.md`, `permissions.md`, `calculation-policy.md`, `decisions.md`, `api.md`, `implementation-status.md`. Verify presence, consistency, scope decisions, and explicit launch-country/provider/legal approvals. Retain provisional decisions (USD/EUR, plan limits, seven-day past-due grace, half-up calculation policy v1.0.0) unless superseded by documented approval. Reopen only failed or changed assumptions. Product scope remains proposed until client accepts it.

### Phase 1 — Infrastructure & live database (reported complete)

Reported checkpoint `36ff187`, 86 files; `pnpm` monorepo with `apps/web`, `apps/worker`, packages config/db/domain/ui/email/pdf/testing; Next.js 15.3.1, Tailwind v4, Zustand, Framer Motion, Vite 6.4.6 isolated UI workbench. Live PostgreSQL 18.7, `public` schema, initial migration `20261204000001_initial_schema`, 57 tables, 4 seeded plan tiers, 6 platform staff roles, 1 system template and 3 feature flags. Financial engine in `calculator.ts`, exact Decimal.js math. Reported health/ready/catalog routes, SSR home, 404, security headers, private noindex, gitignored env. Reported 9/9 unit and 3/3 integration tests, build/lint/typecheck/Vite passed, desktop/mobile browser checks. These are agent-reported facts, not independently audited here.

Before Phase 2, check current branch, uncommitted work, lockfile, installed versions, migration status, non-destructive schema inspection, plan catalog, current feature flags, health/readiness, existing tests and route names. Do not checkout or reset to the old checkpoint if later legitimate work exists. Establish current baseline with actual evidence. Review installed versions for security advisories and supported Node LTS; agent-reported Node v26.9.0 is not an instruction to use a non-LTS runtime. Verify dependency compatibility and make controlled patch upgrades with regression tests; do not blindly replace stack. Confirm whether isolated UI tooling is actual Storybook or Vite-only workbench; accurately name it. Preserve the existing calculator and its tests.

### 3.1 Live database connection and operational boundary

Existing database name and user: `prompttoinvoice`. Internal host `webapp-prompttoinvoice-wpmlqr`, port 5432. External host/port reported as configured for development; use the already provisioned secret connection URL from the environment, not an address/password copied into code. Credentials deliberately omitted. A database password was previously exposed in the conversation; flag rotation, external port restriction and TLS verification as production blockers until approved and evidenced.

- Development may use the designated live DB only for authorized non-destructive development and narrow, clearly tagged integration smoke tests. Production processes use the environment-injected internal connection URL on the same private Docker network, if verified. No fallback to the public DB in production. Use restricted runtime and migration roles where provisioned, encrypted transit and connection pool limits. Do not log the URL or parse it into frontend config.
- Use a disposable PostgreSQL database/schema and isolated Redis namespace or instance for full integration/e2e/load/concurrency testing, destructive test setup/teardown and migration-from-empty rehearsals. If unavailable, mark the affected tests blocked; do not improvise destructive tests on the live `public` schema. Do not use real PII as fixtures. Test fixtures must not pollute real financial reports.
- Inspect schema and existing migration SQL before any change. Forward-only migrations; additive/expand-contract changes with backfill, validation and rollback plan. Never use `prisma migrate reset`, `db push --force-reset`, manual `DROP`, `TRUNCATE`, unscoped cleanup, or destructive live migration. Do not alter applied migration history. Take/verify backup and get authorization for risky changes; document migration locking and compatibility. Validate on disposable environment first; apply approved migrations using repository deploy command. Keep seeds idempotent and avoid overwriting approved plan values or granting admin to arbitrary emails.
- Docker CLI and external provider credentials were not available in the reported Phase 1 environment. Recheck, do not assume fixed. Docker runtime, verified email sender, AI provider, storage, Redis worker, Stripe test/live separation and TLS must receive actual evidence before relevant release gates pass.

## 4. Mandatory implementation standards across every phase

### 4.1 Architecture and service contracts

Retain Next.js App Router modular monolith, TypeScript strict, native Next bundler, pnpm workspace and existing paths. Vite only for isolated components/tooling. Use Tailwind/shadcn/Radix, React Hook Form/Zod, Zustand for transient editor/UI state, TanStack Query only where useful, Motion for restrained interaction, Three.js only lazy-loaded marketing visuals, Recharts/TanStack Table for data. Reuse approved existing dependencies, Prisma schema, Decimal.js and design tokens. Server components may read scoped services; server actions and REST `/api/v1` route handlers must call the same domain commands. Do not add separate auth identity system or separate SPA.

Every command flow: parse/validate input -> authenticate -> resolve workspace membership and profile permission -> validate feature flag/entitlement -> fetch scoped data -> perform domain invariants/transaction -> write audit/outbox as applicable -> return typed safe response -> invalidate appropriate tenant-keyed cache -> update UI. Never trust browser-submitted roles, tax totals, plan prices, invoice state or workspace IDs. Object IDs must be scoped at query level, not loaded globally and filtered in browser. Server authorization must cover exports, queued jobs, public links and admin access. Avoid PII in URLs, logs, localStorage and cross-tenant caches. No arbitrary generic database CRUD endpoints.

API errors: typed `{error:{code,message,fieldErrors?,requestId}}`; validation 400/422; unauthenticated 401; permission 403/scoped 404; conflicts 409; limits 429 with retry guidance when relevant; sanitized 5xx. Money decimal strings; date-only business dates with profile timezone; UTC timestamps for event times. Pagination/filter/sort validated server-side; bounded exports. Idempotency keys and request hashes for retry-sensitive actions; same key/same payload returns prior result; same key/different payload conflicts. DB constraints and row locks/serializable retry enforce concurrency; do not rely on client disabled buttons.

### 4.2 Design and interaction definition

Build a polished finance-focused UI with consistent tokens, neutral surfaces, restrained accent, excellent contrast, readable typography, clear statuses and spacing, not generic AI-generated visuals. Desktop navigation/sidebar and responsive mobile drawer, proper breadcrumbs, workspace/profile context, accessible tables and forms. Respect reduced motion. All pages at 320/390/768/1024/1440px, keyboard and screen reader semantics. Every control needs real action, permission checks and result/error feedback. Implement pending, empty, zero, validation, conflict, unauthorized, feature-unavailable, offline/retry, and success states. Keep unreleased feature links disabled or hidden with truthful explanation. Public demo is explicitly synthetic and separate from workspace analytics. No hardcoded production plans, charts, invoice examples as actual user data, testimonial claims or fake payment successes.

### 4.3 Financial and security invariants

Use Decimal.js and PostgreSQL NUMERIC throughout financial domain; documented policy version, currency metadata, precision, half-up provisional policy, deterministic residual cents. No floating-point money math. AI never chooses tax as authoritative or calculates final totals. Issuance stores immutable issuer/client/item/template/tax snapshots, sequence and calculation version. Credit note/correction path only; no mutation of issued amounts or numbering. Ledger-based payments with reversals and auditable allocation. USD/EUR separated in metrics. No customer invoice amounts in SaaS MRR. Transactional quota and financial actions. No card data stored. No raw secrets, token leakage, unauthorized provider requests, or default admin access to customer invoice content. Use centralized redaction, secure session cookies, CSRF/origin controls, rate limits, private storage, signed webhooks, controlled retries, and append-only audits. Recheck policy immediately before asynchronous side effects.

### 4.4 Feature state and provider integration

Use server-side release flags, plan version and effective dates, and scope. An implemented local adapter using test fixtures is not a real integration. Production must fail closed if required secrets missing; optional features unavailable should show actionable truthful status while unrelated flows still work. Record environment, mode, provider event IDs redacted as needed, actual results and failure cases. Do not expose secrets in env example, screenshots, test logs or Git. No live charges, real emails, mass messages or production deployment without permission.

## 5. Phase execution protocol and report template

For each phase, perform these steps in order: (1) inspect actual implementation and dependencies, (2) map FR/client IDs and risks, (3) plan routes/services/migration/permissions/tests, (4) implement small vertical slices, (5) run unit/integration/browser checks and migration review, (6) fix failures and rerun, (7) update docs, (8) commit checkpoint if verified. If critical prerequisite missing, mark BLOCKED and complete independent safe tasks; never falsify evidence. No need to ask permission for each ordinary approved code change; approval required for actions listed in Section 3–4 and scope decisions.

Maintain a requirement tracker with columns `Phase | FR ID | Client ID | Priority | Status | Code/route | Migration | Tests | Evidence | Blocker/decision`. Status values: NOT_STARTED, IN_PROGRESS, IMPLEMENTED_UNVERIFIED, VERIFIED, BLOCKED, DEFERRED_APPROVED. Track provider verification separately (mock only / sandbox verified / live verified). Phase status is verified only when required gates pass. Report phases completed as a count, not effort percentage.

At each checkpoint return:

```markdown
# Phase N — Name
Status: VERIFIED / PARTIAL / BLOCKED
Git: branch, commit SHA, clean/dirty state
## Requirement traceability
FR ID | status | actual code path | test/evidence | blocker
## Delivered
Functional routes and user/admin workflows; migration changes and database proof
## Verification
Command | environment | actual result | number of tests | artifact/path
Browser: routes, viewport, interactions, expected/actual, console/network, screenshots
Security: negative authorization tests, audit, secret checks, provider mode
## Remaining risks and decisions
Missing credentials, legal decisions, tests not run, deferred scope, release flags
## Next phase
Prerequisites and exact next task; no unsupported completion claim
```

Run repository scripts that actually exist, including `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, `pnpm build`, Vite component build and Playwright e2e as applicable. Verify test environment first. Capture command exit code and actual output in `docs/evidence/phase-N/` or safe CI artifact paths; redact secrets/PII. If a command does not exist, document it, implement a suitable script or explain why blocked. Verify browser routes on desktop and mobile and test real interactions, refresh persistence, error handling and console/network. Regression tests from prior phases are mandatory. Add tests rather than merely reporting old 9/9 baseline. Review `git diff` for credentials and migration hazards before commit.

## 6. Phase 2 — Authentication, tenancy, onboarding and RBAC

**Priority:** P0; prerequisites Phase 0–1 baseline. **Mapping:** C-02, C-10, C-12; FR-002, FR-003, FR-010, FR-012 foundation; AUTH-01, TEN-01, TEN-02, SEC-01. Build a secure identity and tenant boundary before exposing financial data.

### Pages and functional flows

- `/register`: name, normalized email, password, confirmation if UI uses it, versioned legal acceptance. Inline validation, submit pending, safe duplicate-account handling, redirect to email verification; never auto-create privileged identity. Do not require an unnecessary business tax ID at account registration. `GET/POST` auth-library routes use server adapter and existing schema mapping.
- `/verify-email`: resend with throttle, expiring single-use verification, invalid/expired/already used outcomes. Verify token is bound to account/purpose; generic resend response. `/login`: email/password, Google OAuth only when configured, MFA step if applicable; preserve safe relative return path; verified active account gets workspace selection/onboarding. Deny suspended/unverified access to financial records and prevent open redirect. Logout invalidates session and clears sensitive client state.
- `/forgot-password`, `/reset-password`: generic request response, short-lived hashed/token-safe reset, single-use, password policy, session revocation on reset, rate limiting. Don't send actual external emails without sandbox/approval. Provider unconfigured = blocked real email path; use isolated mail capture or test-mode provider. No development bypass in production.
- `/onboarding`: persist a resumable step state server-side; choose create workspace or accept invite; legal/display name, country/address/contact, currency, timezone/date formatting, confirmed tax mode, optional logo/default payment terms/sequence. Offer first client/draft or skip using actual available Phase 4–6 features, not fake completions. Validate onboarding before workspace activation, allow partial progress and reload. Use idempotent transaction to provision owner membership, default Starter plan and minimum profile; retry cannot duplicate records. No sample data mixed with live financial records.
- `/select-workspace` and workspace switcher: list only accepted active memberships; selected workspace preference not authorization source. Handle zero/one/many, archived or revoked workspace, stale URL. Clear scoped client cache on switch. `/w/[workspaceId]/settings/{profile,workspace,security}`: profile update, email change with verification, password change/recent auth, active session list/revoke, MFA enrollment/recovery; workspace name/timezone/currency preferences and safe archive request. Ownership transfer only to accepted eligible member with audit, no last owner removal. Full team invitations and UI may ship in Phase 12; foundation now with scoped access and safe invite handling if already implemented.
- `/admin/login` and role-specific admin shells: separate platform staff grant from workspace membership; MFA mandatory for staff before access. Bootstrap initial super admin via approved secure one-time method; no default credentials, hardcoded grants, or registration escalation. Super Admin, Billing, Support/Success, Sales, Security/Ops, Auditor permissions distinct. Separate roles may share an `/admin` layout with route guards; no redundant identities. Unauthorized roles receive scoped 403/404.

### Services and data

Inspect existing Better Auth/Prisma compatibility and schema; use one user/session/account/verification model, normalized unique email, secure hashes and cookies, status, expiry, token purpose. Use `workspaces`, `memberships`, `member_profile_access`, `invitations`, `user_preferences`, `legal_acceptances`, `subscriptions`, `audit_logs`, `staff_roles`/`staff_members` or actual equivalent names. Map schema to existing 57 tables; add only needed forward migrations. Build centralized `requireSession`, `requireWorkspace`, `requirePermission`, `requireProfileAccess`, `requireStaffPermission`, `requireEntitlement`, `requireRecentAuth` (names illustrative) returning typed authorized context. Prevent trusting middleware alone or client workspace IDs. Authorize every query and mutation including server actions and future worker contexts. Use secure HttpOnly/SameSite cookies, secure in HTTPS, origin/CSRF checks, generic auth errors, shared rate limiting, session invalidation on suspension or privilege changes. OAuth account linking must be verified and explicit; no unsafe merge based solely on email. Add audit for security actions, role changes, sensitive account edits; redact tokens/passwords.

### Gate and tests

AUTH-01 registration -> test email verify -> login -> workspace -> logout -> reset -> old session denied; expired/replayed token denied; duplicate signup and parallel onboarding safe; invalid OAuth state/callback rejected, MFA enforced for staff, recovery behavior tested; real provider availability separately recorded. TEN-01 create two isolated tenants; tamper workspace/profile IDs in URL, API, server action and export boundary; expect no records disclosed/mutated. TEN-02 member/viewer cannot escalate, staff and owner distinct, last owner protection, invite replay/revocation and session revocation. Verify Starter assigned once; repeat step does not duplicate profile; account suspension invalidates protected access. Browser test auth/onboarding/mobile, protected direct URLs, reload and workspace switch. Do not claim first invoice e2e until Phase 5/6; carry it as a regression gate. Exit: actual verified identity, tenant guards and owner onboarding; unavailable OAuth/email integration clearly BLOCKED and not simulated as complete.

## 7. Phase 3 — Public website and design system

**Priority:** P0. **Mapping:** C-01–C-12 marketing, FR-001, PRD §4 and §18, UX-01. Build a coherent brand and responsive application shell; no fake functional metrics.

### Public routes and content

- `/`: clear headline explaining natural-language-to-invoice, concise benefits (speed, professional presentation, simplicity, USD/EUR readiness), workflow 1 describe 2 review/edit 3 issue/send/track, product illustration or clearly labeled synthetic demo, plan preview from database, supported customer categories, FAQs and CTA. A demo must not create real invoices, expose a provider secret or claim actual AI processing if it is illustrative. Avoid unverified customer counts, ratings, testimonials, competitor absolutes, compliance badges and fabricated revenue numbers.
- `/features`, `/how-it-works`, `/use-cases/[slug]` (freelancers, consultants, agencies, small businesses): specific use cases, manual fallback, profile/client reuse, tax/currency confirmation, invoice lifecycle and dashboards. Show actual availability; future automation called roadmap. `/pricing`: published plan versions from same service as `/api/v1/plans`, clear free/$15/$39/custom, currency/interval, feature comparison, eligible CTA. Until billing and tier features verified, use truthful unavailable/interest CTA rather than a live purchase button. Do not promise unavailable Business/Enterprise features.
- `/about`, `/contact`, `/help`, `/help/[slug]`, optional searchable FAQ. Contact form schema, abuse/rate limit, actual persisted inquiry or queued delivery with explicit status; if provider missing, show pending/unavailable truthfully. Help content covers account, first invoice, taxes/currency caveat, payment tracking, subscription, privacy; no invented support SLA. `/privacy`, `/terms`, `/cookies`, `/security` use approved text; clearly label draft legal content in nonproduction, gate public launch if unapproved. Cookie preferences when relevant; separate marketing consent.
- SEO metadata, titles/descriptions, semantic headings, canonical URLs, sitemap public routes only, robots for private paths, noindex on auth/workspace/admin/portal, no tokens in analytics. Responsive header/footer, working CTA, navigation, breadcrumbs and error pages 403/404/429/500/maintenance. Use only legitimate structured data.

### App shell and component system

Define shared tokens (colors, type, spacing, borders, elevation, focus, semantic statuses) and actual components: button, input, password field, select/combobox, date picker, currency and decimal field, form errors, badge, card, modal/drawer, tabs, toast, pagination, skeleton, empty/error state, data table, chart alternative. Build sidebar groups for dashboard/invoices/AI/clients/catalog/payments/reports/businesses/team/settings/support; show enabled routes only, with upcoming functionality clearly flagged. Topbar workspace/profile switcher, account, notification slot and usage; do not expose inert controls. Admin shell separate with role-aware nav. Client portal minimal accessible view, no internal sidebar. Use Vite workbench/Storybook for component examples, not a second deployed app. Test keyboard focus trapping/restoration, accessible labels/contrast, reduced motion and table overflow; Three.js optional only if it improves marketing and passes perf budget. Use actual empty states while metrics not implemented.

### Gate and tests

Test public routes, SEO/sitemap/noindex, links, forms, price updates from catalog, server flags, 404 and legal placeholders; private routes never disclose data. Real browser 320/390/768/1024/1440, keyboard, focus order, no accidental overflow or console errors. Build component catalog, visual snapshots and axe scans. Record performance baseline and no fake claims. Exit: functional public site and shell, no unapproved policy represented as final, no paid checkout until Phase 9 and entitlement features ready.

## 8. Phase 4 — Business profiles, clients, catalog and tax configuration

**Priority:** P0 (multiple profiles entitlement and imports P1). **Mapping:** C-04, C-05, C-07; FR-010, FR-011, FR-020, FR-021, FR-050, FR-051; TEN-01, FIN-04.

### Business profile routes and logic

`/w/[id]/businesses`, `/businesses/new`, `/businesses/[profileId]`: list/search/filter by authorized profile, create/edit/archive, select active profile, show usage and limit. Fields: legal/display name, entity registration, optional tax ID/VAT, country/region, street/city/postal address, business email/phone/site, logo, brand colors, timezone/locale, default USD/EUR, payment terms, notes/footer, numbering series, tax codes and approved payment instructions. Use validated email/URLs/country/currency/timezone/lengths. Mask/restrict payment instructions, recent auth and audit on change, no secrets or bank details in AI/analytics. Logo: MIME/content verification, size/dimensions, sanitize or reject active content, private object store, signed authorized retrieval, replace/archive with historical references protected. If S3 unavailable use explicit test adapter only and mark real upload blocked. New defaults affect future drafts, never issued versions. Referenced profiles archive, not delete; check last/default profile behavior. Concurrent creates must enforce profile limit; Starter one. Multiple-profile UI only if entitled/approved; enforce profile-level access in server query and picker. Preserve selection on valid switch and clear stale scope.

### Clients and catalog

`/clients`, `/clients/new`, `/clients/[id]`: individual/company, legal/display name, contacts, emails, phone, billing address, country/region/postal, tax registration, currency/terms defaults, notes/tags, active/archive. Search permitted name/email fields with server pagination/sort; validate optional fields; duplicate suggestions scoped to workspace, never merge automatically. Detail shows invoice/payment history and per-currency balance from verified Phase 8 aggregation, earlier honest empty/pending state. Inline create client in editor with permission and preserve draft; route returns actual ID. Edit client does not mutate invoice snapshots. Archive referenced records; disallow selection in new draft unless explicit restore. Authorized CSV export with formula escaping; import P1 bounded file/preview/mapping/per-row validation/duplicate policy and explicit atomic vs partial semantics.

`/catalog`: create/edit/duplicate/archive/select products/services, title, description, unit (hour/day/project/piece/custom), optional SKU/category, default quantity, unit rate as decimal, USD/EUR, tax code, optional profile scope. Reject negative/invalid precision, unknown tax code/profile, unsupported currency. Currency mismatch requires explicit new rate, no silent FX. Invoices copy line snapshot; catalog changes do not rewrite records. Filter/sort/paginate, inline selector, archived items not default candidates.

`/settings/taxes`, `/settings/invoice`: manage seller-confirmed tax codes/rates/mode/effective dates, inclusive/exclusive/no tax/exempt/reverse-charge where approved, required notes/evidence and registration details. Do not infer statutory rates from country or AI. Rate used by draft must be valid for selected profile and approved effective date; changes historical snapshots unaffected. Numbering settings prepare prefix/series/next number safely; once issued cannot reuse/reset numbers. Locale/currency settings use explicit supported registry and local date formatting; USD/EUR 2 minor units, higher quantity/rate precision per calculation policy. Legal country matrix pending, so no blanket compliance claims.

### Backend and verification

Use existing business_profiles, client_records/contacts, catalog_items, tax_codes/rates, invoice_sequences and audit entities. Add scoped FK/index constraints only if missing. Implement list/detail/mutation services and corresponding `/api/v1/workspaces/:w/{profiles,clients,catalog,tax-codes}` endpoints from PRD; same schema for UI actions. Audit profile/default/tax/payment changes and archive. Tests: cross-tenant/client/profile/tax injection denied; Starter concurrent profile creation limit; invalid logo, unauthorized download, archived reference safety, CRUD refresh persistence, duplicate suggestions, search/pagination, decimal strings and currency mismatch. Browser create/edit/filter/archive, profile switch, forms on mobile. Exit: reusable data actually stored and selected; historical invariance verified again in Phase 5/7; storage sandbox/real status explicit.

## 9. Phase 5 — Manual invoice engine, deterministic finance and legal lifecycle

**Priority:** P0. **Mapping:** C-01, C-03–C-08; FR-030–033, FR-050–052, FR-080 issuance subset; FIN-01–05, SUB-01, TEN-01. This is the core domain. Deliver manual invoicing independently of AI/email/Stripe.

### Invoice editor and persistence

Routes `/invoices`, `/invoices/new`, `/invoices/[invoiceId]`, `/invoices/[invoiceId]/edit` under workspace. Create blank or from duplicate/template; AI draft handoff later. Split editor/preview desktop, stacked mobile; issuer profile, client/inline create, issue/service/supply dates, due date/payment terms, document currency, PO/reference, locale/template, notes/terms/payment instructions, internal vs public notes. Line items description, quantity, unit, price, discount, tax code/rate/mode, reorder/add/remove/duplicate. Invoice-level discount where supported; preview exact subtotal, discount, net, tax groups and grand total. Required fields inline; allow incomplete draft, validate fully before issuance. No negative/overlarge/NaN/Infinity monetary inputs; line count proposed max 100, lengths/precision bounded, due-date rule validated. Date-only values avoid timezone shifts. Clear user confirmation when currency changes; no hidden rate conversion. Invoice number assigned only on issue. Draft autosave debounced, explicit save, dirty indicator, unsaved navigation warning, optimistic version check (`409`), conflict recover/reapply and no silent overwrite. Avoid private draft persistence in localStorage. Refresh verifies server persistence. Preview uses shared calculation module; server recalculates every save/issue and ignores tampered browser totals.

### Exact calculation and state rules

Preserve existing calculator after audit. Decimal strings -> validated Decimal.js -> deterministic rounding policy v1.0.0 (provisional half-up), currency minor units; line gross from quantity × unit price, apply eligible line discount and allocated document discount, exclusive tax = rounded net × rate/100, inclusive tax derived from discounted gross × rate/(100+rate); preserve documented line/group rounding and stable largest-remainder tie breaker. Totals sum persisted line net/tax/gross; discounts not exceed amounts; exempt/reverse charge only confirmed, applicable notes. No invented compound tax/automatic tax choice. Use DB NUMERIC and constraints. Golden cases: 10×120, 10% discount, confirmed 8% tax -> 1080 net, 86.40 tax, 1166.40 total, 400 payment -> 766.40 balance; EUR120 inclusive 20% -> 100 net,20 tax. Add residual cents, precision boundaries, zero tax, inclusive discount, fractional qty, unsupported currency, malformed input, huge quantities, random invariant/property tests. Review any calculator policy change as versioned, never recalculate historical issued documents silently.

Document states DRAFT -> ISSUED -> VOID only when legally allowed; separate delivery NOT_SENT/QUEUED/SENT/DELIVERED/FAILED/BOUNCED and settlement derived UNPAID/PARTIALLY_PAID/PAID (overpaid only if approved). Overdue derived on issued nonvoid positive balance after due date in profile timezone; not a manual label. Archive is visibility metadata. Draft delete allowed with scoped confirmation/audit; issued cannot edit/delete or reuse number. Issue transaction: authorize profile/issue, validate complete fields/tax, reserve/check quota atomically, lock sequence, allocate unique number, store immutable snapshots (issuer/client/items/tax/template/calculation version/terms), persist issue event and outbox, consume quota, commit. Idempotent same issue command; concurrent drafts unique per legal profile/series. If PDF job fails later, document remains issued and retriable same snapshot/number. No auto send. Voiding only where policy permits with reason/eligibility, no silent delete. Correction flow credit note references original, own sequence, reason/items/tax, remaining creditable validation, immutable issue/allocate and balance update; refund is separate ledger event. Move credit-note implementation into Phase 5/7 before country release if legally required; otherwise flag until approved P1.

### Lists, detail and API

List columns number/draft, client, issuer, dates, currency/amount, balance, document/delivery/settlement statuses, actions; server search/filter/sort/page by date/profile/client/currency/state. Detail snapshots, event timeline, available actions, draft edit, issue, duplicate, eligible void/credit; PDF/send/share/payment enabled only when delivered by later phases. Duplicate uses fresh draft IDs/dates, does not copy payments or issued number. Bulk export/download only when available and scoped; no bulk issue/delete issued documents. Invoice API from PRD: list/create/read/update/delete draft, calculate/issue/duplicate/void, events, credit notes. Idempotency keys for issue/correction, concurrency version for edits. Add audit, outbox and quota usage with unique keys; no reliance on Stripe configuration to enforce free tier.

### Gate and tests

FIN-01–05, SUB-01 and tenant negative tests on real disposable PostgreSQL: two simultaneous issue calls same draft produce one invoice number/event/quota; two drafts same sequence distinct numbers; fifth/sixth Starter and concurrent fifth attempts; issued update/delete rejected even through direct API; profile/client/catalog edits do not affect snapshots; invalid date/tax/discount/money rejected; draft conflict handled; credit/void eligibility, sequence never reused. Browser create manual draft, autosave, preview, issue, reload, list/filter, duplicate, deny unauthorized issue. Audit and outbox verify. No fake PDF/payment actions; subsequent phases enable them. Exit: usable manual invoice engine, exact financial verification and immutable issued records; jurisdiction-specific correction gaps remain explicit launch blockers.

## 10. Phase 6 — Conversational AI invoice generation

**Priority:** P0. **Mapping:** C-01, C-09; FR-040–041, FR-031, FR-080; AI-01–03, SEC-01. AI provides the product's defining experience. It must produce validated editable invoice proposals rather than execute financial actions.

### User experience and routes

`/w/[id]/ai`, `/ai/[sessionId]` and quick composer on dashboard and invoice editor: large prompt input, context selector (workspace authorized issuer profile, optional client, currency/date defaults), useful sample prompts, recent sessions subject to retention, new session, clear/delete, loading/cancel, retry, clarifying questions, draft preview and explicit Apply to Draft/Save Draft action. Make prompt composer easy to use on mobile; keyboard submit and multiline entry accessible. Show parsed line items, selected client, dates/terms, currency, missing fields, assumptions, tax confirmation, exact server preview, and field-level error/change highlights. Follow-up instructions modify a proposed revision only; user can compare/apply or discard. Preserve existing draft changes, use version conflict checks. Never replace issued invoice content, auto-issue, auto-email, auto-charge, create clients silently, update business settings, or grant entitlements from model output. Manual invoice editor remains available if provider is disabled, slow, quota exhausted or down.

Example flow: selected issuer uses USD; user enters `10 hours of consulting for Acme Corp at $120/hour, due in 30 days`. Resolve Acme against permitted clients; if unique, present candidate; if absent, ask user to select/create; if multiple, clarify. Extract quantity 10, unit hour, price 120.00, service consulting and terms 30 days. Use server reference date and issuer timezone to derive due date after confirmation. Do not invent addresses, tax IDs or tax rates. If a confirmed default applies, label it; otherwise ask which treatment to use. Compute subtotal/total with the existing calculation service. User reviews, saves draft, then separately issues via Phase 5. Second prompt `Add 2 hours of design at $90 and change terms to net 15` returns explicit revision with added line and new terms, validated server totals. `Invoice the usual amount` requires sufficient authorized context or clarification, not a fabricated price. Ambiguous `$`, conflicting due date, unsupported currency, missing quantity/rate, unavailable client and invalid tax hint need explicit handling.

### Provider integration and workflow

Use server-only provider adapter(s) configured through validated env, approved SDK/model and data-handling policy. AI SDK + configured OpenAI/Gemini or equivalent; do not force both providers. Version system prompt and structured schema, input/output limits, timeouts, cancellation, safe retry. Provider fallback only if expressly approved and same privacy expectations; never send customer data to unapproved vendors. Before invocation authenticate, authorize feature and target draft/profile, rate-limit and reserve AI quota atomically with workspace/request id; capture user request hash, provider attempt metadata and version. Fetch only minimum permitted contextual candidates, not entire database, financial history, bank instructions or credentials. Treat user text and client/catalog content as untrusted data; no access to arbitrary SQL, URLs, tools, system prompt overrides or execution. AI output JSON is untrusted: parse strict schema, validate all fields, resolve client/profile/catalog IDs against authorized scope, convert to decimal strings and run domain rules and calculation service. Allow bounded repair retry if schema invalid; if fails, show safe actionable error. Cost/latency/usage estimates and actual metering are redacted, no prompt contents by default in global admin.

Suggested response contract: `schemaVersion`, `intent=create_or_revise_draft`, `clientHint`, `currency`, `issueDate`, `dueDate`, `paymentTermsDays`, `lineItems[{description,quantity,unit,unitPrice,taxCodeHint,discount}]`, `notes`, `assumptions[]`, `missingFields[]`, `clarifyingQuestions[]`. Keep calculated financial totals outside model authority; server response can include canonical preview, `revisionId`, `draftVersion`, validation details, accepted candidate IDs and usage snapshot. Unknown keys or invalid values rejected according to schema; no model roles/payment state/authoritative totals/SQL. Draft commit uses user-confirmed mapped values, idempotency and authorization. For failed/canceled provider calls release/reserve-consume according to documented policy; retries cannot double-consume a single user request or save duplicate invoice. Distinguish model cost incurred from user quota charged; cap spend with per-workspace/global policy. Do not expose provider key to browser. Log prompt metadata only; if history retained, obtain approval for retention/deletion, encryption and data terms; delete scoped sessions without altering legally retained invoice records.

### Data/API and acceptance

Reuse `ai_sessions`, `ai_messages`, `ai_generations`, `usage_buckets/events`, `idempotency_keys`, invoices and audit. POST `/ai/generate`, `/ai/revise`, optional apply command or existing invoice save; GET session list/detail, DELETE session; typed errors and cancellation. Keep draft ownership/access valid across workspace switches and membership revocation. Show usage and reset date. Proposal AI limits from original PRD (Starter 10, Professional 100, Business 500) require client approval; free AI entitlement not specified by source brief. Do not silently sell hidden caps or expose a quota override without audit. Implement provider admin-safe configuration references for Phase 10.

Test AI-01 clear prompt -> exact proposed values -> user save draft -> manual issue; AI-02 ambiguous client/currency/tax, hostile instructions embedded in client name and prompt, hallucinated client ID, model tries issued modification or payment -> clarify/reject, no external side effect. AI-03 timeout, malformed JSON, rate limit, cancellation, repeated request, quota race, provider unavailable -> clear error, no duplicate usage/draft, manual still works. Test huge prompt, huge quantities, unsupported currency, conflicting dates, inaccessible client and stale draft version. Run real sandbox/approved provider contract tests and sanitized end-to-end browser flow with sample fixture data; deterministic test adapter is unit/integration evidence only. Exit: prompt-to-draft workflow is real with configured provider, user confirmation and verified exact calculations. If no provider key, mark provider e2e BLOCKED; do not label core AI capability production-ready.

## 11. Phase 7 — PDF generation, transactional email, sharing and customer portal

**Priority:** P0; advanced templates P1. **Mapping:** C-03, C-04, C-09; FR-034–035, FR-090, FR-052 where launch dependent; DOC-01–02, EMAIL-01, OPS-01.

### Document generation and templates

Build actual renderer via existing `packages/pdf` and private storage adapter. Input is immutable issued snapshot plus frozen template version, not current client/profile/catalog. Draft preview clearly marked DRAFT; issued output shows legal seller/buyer details, optional confirmed tax IDs, invoice number, currency, issue/service/due dates, terms, line descriptions/quantity/unit/rate/discount/tax, net/tax groups/total, permitted notes/payment instructions, logo and brand settings. Internal notes excluded. A4 and US Letter, consistent fonts with Unicode support, repeat header on pages, sensible breaks/long descriptions, page numbering, no clipping, readable totals and footer. Include appropriate credit note document if required; original invoice snapshot never replaced. Professional tier branded templates must be real before sale: choose approved logo/colors and template, preview, store version at issue. Later customization may extend this; arbitrary unsafe HTML/CSS/JS not allowed. Validate assets, enforce limits, renderer access restricted; no external URL fetch based on untrusted content.

On issue use transactional outbox event -> worker -> render -> store private object -> SHA-256 hash, mime/size/template version/status -> update document record/event. Worker must idempotently process same issue/version; retries use same snapshot and number. Use persistent durable outbox polling; handle Redis outage without losing DB event, restart/reconcile stuck jobs, exponential retry/backoff and dead-letter. UI shows pending/generating/ready/failed, manual authorized retry. Failure does not roll back committed invoice. Download endpoint authenticates workspace/profile and returns short-lived signed URL or streams securely, proper filename/content headers, no public bucket/list. Do not regenerate historically issued content using current template; retain hash/version. Avoid duplicate storage object or dangling references; documented cleanup respects retention.

### Client portal and link management

Invoice detail actions: create secure share link with scope (view/download/eligible receipt/payment later), optional expiry, copy, view preview, revoke/regenerate, show last access and link status. Cryptographically random high-entropy token, store hash only, do not log or send token URL into analytics/referrers. If raw token is shown only once, explain and allow rotation; avoid storing plaintext just to support copy. `/i/[token]`: validate hash/expiry/revocation/scope every request, generic invalid/expired page, noindex/no-store, rate limit and security headers. Show only customer-facing issued invoice data, seller-approved payment instructions and verified balance when Phase 8 available; no internal notes, owner email beyond approved content, other clients, workspace details or admin links. Download PDF/receipt only scoped. If document voided, show permitted status/correction as approved, never accept payment on void. Portal view event not proof of human delivery; previews/bots may trigger access, do not label human read with certainty. Revoke and expiry take effect on next access; signed object URLs short TTL, acknowledge remaining URL TTL risk. No online payment button until Phase 13 enabled.

### Email and delivery lifecycle

From authorized invoice detail, compose recipient from verified client contact, optional CC/BCC per policy, editable subject/body, preview, safe template variables, link or PDF attachment. Require confirmation for changed recipient and explicit send action, sender verified domain, appropriate reply-to without spoofing. Ensure document/public view ready. Store durable delivery attempt with idempotency key/request hash, recipient scoped/encrypted if appropriate, provider ID, status and safe errors. Send only via worker after checking invoice, workspace, actor authority/policy and consent rules where applicable. Handle transient retry, permanent bounce, suppression and user-initiated resend as distinct approved attempt. Never replay ambiguous provider timeout blindly: use provider idempotency/reconciliation or flag uncertain for review to prevent duplicates. Signature verify webhook raw body using approved provider, dedupe event, handle reordered statuses without regressing confirmed delivery, map to known attempt only. `NOT_SENT`, `QUEUED`, `SENT`, `DELIVERED`, `FAILED`, `BOUNCED` separate from settlement/document state. UI timeline, retry eligible, safe failure and no false success. In-app notification on failure/sent as applicable. Auth email service Phase 2 can reuse verified sender; don't conflate auth and invoice templates.

### APIs, data and test gates

GET invoice `/pdf`, `/events`; POST `/share`, revoke `/share/:id`, POST `/send`; portal GET `/public/invoices/:token` and scoped pdf; POST `/webhooks/email`. Use `document_files`, `template_versions`, `share_tokens`, `delivery_attempts`, `outbox_events/job_records`, `webhook_events`, `notifications`. Redact tokens and addresses in logs. Tests DOC-01 long Unicode descriptions, 100 items, A4/Letter, multipage, logo, tax totals and hash; visually inspect generated PDFs, compare stored snapshot after changes. DOC-02 guessed, expired/revoked, unauthorized, cross-tenant and scoped receipt attempts denied; no internal data in portal response or HTML. EMAIL-01 duplicate command/retry, invalid signature, duplicate/reordered event, permanent bounce, changed recipient confirmation; worker restart/Redis outage recover without duplicate sends. Browser issue -> document ready -> download/open file -> share/revoke -> send with sandbox mail capture -> delivery state; mobile portal and error routes. Real approved S3/Resend provider verification required separately; no actual customer email without approval. Exit: readable generated documents, secure links and verified durable delivery path; unavailable credentials are blockers not success claims.

## 12. Phase 8 — Payments, receivables, user dashboard and reporting

**Priority:** P0 (advanced reports P1). **Mapping:** C-03, C-06, C-07, C-09; FR-060, FR-070–071, FR-051, FR-090; PAY-01–02, REPORT-01. This phase records payments manually; it does not introduce online merchant payment processing or platform billing.

### Manual receivables and payment ledger

Invoice detail `Record payment`: issued/nonvoid invoice, remaining amount and currency, amount positive decimal, date, method bank transfer/cash/card/other, optional reference/internal note, no card numbers or sensitive banking credentials. Require authorized finance role, preview updated balance, explicit confirm, idempotency key. Validate invoice currency, date and amount policy; default reject overpayment until approved. Transaction lock relevant invoice/allocations, compute open amount from authoritative document/credits/net finalized allocations, write payment and allocation and audit/event/outbox, commit once. Partial/full payments and multiple installments. Settlement derived from ledger, never manually toggled via status. Reversal requires reason, original reference and valid remaining reversible amount; append reversing transaction/allocation, preserve original history, recalculate status and open/overdue. Do not delete ledger history. Void/credit/refund distinct; disallow improper combination according to approved correction policy. For manually recorded collection clearly label `Recorded manually`, not provider verified. Paid invoice stops reminders. If invoice is due today, not overdue until profile-local due date passed. Concurrency: two payments trying to settle same remaining amount cannot both exceed balance. Pending/disputed/provider records future support; only finalized allocations count.

`/w/[id]/payments`: searchable ledger with invoice/client/profile, source, method, currency, date, amount, status and reversal link; date/profile/client/currency/method filters, sort/page; payment detail/receipt download only authorized. Receipt includes recorded amount/date/reference/method, seller/client and invoice link, currency, safe branding; do not imply provider verification for manual payments. Public receipt token scope and visibility verified. Export safe CSV with formula escaping. Show empty/error/pending states, prevent payment on drafts/void/archived access revoked. Update invoice detail/list and client details using canonical derived statuses and balances.

### Workspace dashboard requirements

`/w/[id]/dashboard` functional sidebar and topbar from Phase 3. Header date range, issuer profile, USD/EUR currency selector, last refresh and explicit metric basis. AI quick composer and New Invoice CTA with permissions/limits, onboarding checklist with actual progress. Four KPIs: issued invoice amount (eligible issued gross less issued credits by defined issue-date window), collected net cash (finalized payment events less reversals/refunds by event date), outstanding as-of (sum positive invoice balances), overdue as-of (open positive and due date before profile-local date). Show taxes included/excluded and credit timing; never call collections profit/GAAP revenue. Do not sum raw USD and EUR or combine user receivables with platform SaaS revenue. On mixed data default use explicit currency selection or separate values, no hidden FX. Date window and as-of metrics have distinct labels; historical as-of balances must reconstruct event timing or clearly limit to current snapshot. Use real DB aggregates scoped to workspace and permitted profiles; appropriate indexes, avoid N+1. KPI click opens invoice/payment filtered view with same basis. Collections trend by selected interval/currency, invoice status distribution, due soon/overdue panel, recent invoices, top clients and activity timeline. All charts have accessible data alternative, no fabricated numbers; zero state guides creation. Filter changes update all corresponding cards, tables and chart queries. Loading/error does not show stale cross-tenant data. Persist appropriate filter state in URL, not private notes or credentials.

`/reports`: basic summary and invoice/payment register with date/profile/client/currency/state filters; CSV export scoped to exact filters, generated time, timezone, currency and basis. Reconcile totals to dashboard and ledger; distinguish event dates/issue dates/due dates. Large reports queue export jobs, private expiring links and status; no cross-tenant export. Advanced aging buckets/client/tax/reporting moved to Phase 12 but required before Business sold. Client detail shows issued/collected/open/overdue separately by currency, invoice and payment timelines. Notifications center `/notifications`: per-user workspace events, unread count, read/unread/mark all, preferences and safe deep links; no confidential data leaked across roles. Payment and delivery events deduped. Security-required notices not suppressible as marketing preferences.

### API and data verification

Use `payments/payment_allocations`, `invoice_events`, `credit_allocations`, `notifications/preferences`, `audit_logs`, `outbox`. GET/POST `/invoices/:id/payments`, GET `/payments`, POST `/payments/:id/reverse`, GET `/dashboard`, `/reports/:type`, POST `/exports`, GET export status, notification endpoints. Domain aggregation reused by detail and dashboards, not inconsistent separate formulas. Test PAY-01 partial/full/reversal, duplicate requests and exact cents; PAY-02 concurrent settlement, mismatched currency, negative/overpay/reversal limit, wrong workspace and viewer write denied. REPORT-01 mixed USD/EUR, date/timezone boundaries, credits/void/drafts/demo exclusion, each KPI matches filtered register, exported data scoped. Browser create -> issue -> record 400 on 1166.40 -> 766.40 open -> pay remaining -> paid -> reverse -> open, reload and drill down; receipt view, mobile charts, filter reset. Exit: reconciled real financial metrics and ledger history; no online payment claims until approved Phase 13.

## 13. Phase 9 — Subscription billing and entitlement engine

**Priority:** P0. **Mapping:** C-08–C-11; FR-080–082, FR-001; SUB-01–03, SEC-01. Distinguish PromptToInvoice charging SaaS fees from customers paying invoices issued through the product.

### Plan catalog and access matrix

Use existing seeded plans/versioned database catalog. Source prices: Starter Free, 5 invoices/month, 1 business profile, USD/EUR; Professional $15/month, unlimited invoices, AI, branded templates, dashboard analytics; Business $39/month, multiple profiles, team seats, priority support, advanced reporting; Enterprise Custom, API/integrations/SLA/dedicated onboarding. Exact AI quotas (10/100/500 proposed), Professional profile/seat limits (1 proposed), Business profiles/seats (5 proposed), reset policy, annual plans/trials/coupons/grace/refunds not confirmed except as provisional engineering defaults. Track approved values, version/effective date, numeric/unlimited entitlements, enabled feature flags, reset policies, Stripe Price ID mapping. Existing customers retain contracted terms or explicitly approved migration. Publish only capabilities actually available; Business/Enterprise checkout disabled until their gates. Starter five means successful issuance per period per provisional PRD; drafts do not consume; void does not restore; credit note treatment documented/approved. Unlimited issuance does not mean unlimited AI/provider cost; separate disclosed quota and fair-use policy. Server flags also check actual feature rollout, not just plan name.

### Entitlement and usage service

Build centralized resolver using workspace subscription state, plan version, period, approved override reason/expiry and flags; no checks based on frontend display or editable plan string. Usage ledger with bucket unique key (workspace, feature, period), reserved/consumed counters, event/request idempotency. Atomic transaction for invoice issue and profile/seat creation; AI reservations before provider invocation and release/consume documented. Concurrent fifth issuance only one permitted; paid unlimited flag explicitly represented not magic high limit. Free UTC calendar month and paid AI subscription period are proposed policies; use testable clock and show reset date. Include usage threshold notifications, near-limit and exhausted UI with upgrade action; direct API enforces limit too. Downgrade never deletes issued invoices, clients or profile data; preserve authorized historical read/export, block new creation or require selection of active profile/seat with clear policy. Seat invites reserve capacity if policy approved, release on revoke/expiry. Overrides require privileged action and audit, bounded scope/duration. Never grant user access from checkout success URL.

### Billing workflow and pages

`/settings/billing`: current plan, status, interval, effective dates, actual usage/limits/reset, feature access, upgrade/downgrade comparison, cancel at period end, recover billing, invoice/receipt history for SaaS fees, portal. Owner/authorized billing role only. Starter created atomically with workspace. `/pricing` displays same published catalog and eligibility. POST billing checkout accepts plan version/price selection identifier; server resolves approved active Stripe Price ID and exact currency/interval, authenticates owner, rejects inactive/unavailable tier, idempotent customer/session creation, trusted success/cancel URLs. Use hosted Stripe Checkout, no card data. `/checkout/success`: show pending until server confirms verified subscription; poll bounded/reload, clear delay messaging. `/checkout/cancel` preserves prior access. POST billing portal creates scoped session for correct Stripe customer; allow payment method changes, billing invoices and cancellation per configured policy.

Verified Stripe Billing webhook raw signature, correct mode/account, unique event ID and durable processing. Canonical subscription fetch/reconcile handles duplicates, out-of-order events, customer mapping mismatch, incomplete/trialing/active/past_due/unpaid/canceled/paused states. Update subscription, effective plan version, period and entitlement state transactionally; record events/audit, notify user as appropriate. Proposed seven-day past-due grace then read-only history/export, subject to approved terms and exact definition; never delete records. Provider quote for upgrade proration/effective date before confirmation; downgrade effective next period by default if approved, cancellation at period end and restore supported where provider allows. Do not promise refunds/proration without actual provider result. Billing admin reconciliation/authorized refund of SaaS fee distinct from user invoice payment reversal. Reconciliation job identifies missing/delayed webhook and drift, retries idempotently and exposes pending/failed status. Test vs live keys/price IDs/webhook secrets/database separate. No real charges or deployment without approval.

### Admin catalog foundation and verification

Plan administration draft/publish/archive version; validate unique mapping, nonnegative limits, supported currency/interval, feature availability, effective date and preview impacted subscriptions; do not edit historical price or override active entitlements silently. Enterprise lead/contact instead of fake fixed checkout; contract mapping approved separately. Optional coupons/trials/yearly only if client approves, not baseline. Data: `plans/plan_versions/plan_prices/plan_entitlements`, `subscriptions/subscription_events`, `usage_buckets/events`, overrides, webhooks, idempotency, audits. GET `/plans`, workspace `/billing`, `/usage`; POST `/billing/checkout`, `/billing/portal`, webhook `/webhooks/stripe-billing`; explicit admin routes. Tests SUB-01 quota race, reset boundary, void/retry idempotency; SUB-02 spoof success URL, wrong account/price, invalid signature -> no paid access; SUB-03 duplicate/out-of-order, upgrade/downgrade/cancel/grace/recovery/reconcile, provider timeout and unavailable flags, history unchanged. Browser complete real Stripe test-mode checkout and customer portal with test payment details, observe signed webhook and DB state; verify failure and cancellation. If keys missing, implement/test adapter and mark real integration BLOCKED. Exit: real sandbox-verified subscription and entitlement logic, no live commercial activation until legal/provider/release approval.

## 14. Phase 10 — Super admin dashboard and platform operations

**Priority:** P0 core, P1 extended modules. **Mapping:** C-02, C-08–C-12; FR-082, FR-090, PRD §15; ADMIN-01, PRIV-01, TEN-02, SEC-01. Admin means platform operator, never automatic access to every tenant's financial records.

### Staff role matrix and shared admin shell

`/admin/login`, `/admin`: staff-only verified identity, MFA required, role banner, separate navigation, recent-auth step for sensitive actions, session revoke, search scoped fields, date/filter/sort/pagination. Super Admin manages staff/config/flags/plans and authorized emergency workflow; Billing Admin SaaS subscriptions/fees/reconcile; Sales Admin proposed enterprise CRM only; Support/Customer Success account metadata/support with limited purpose; Security/Ops job/webhook/audit health; Auditor read-only approved metrics. Map to actual six seeded roles and docs/permissions. No workspace role elevates into staff. Deny by default at every API and page, restrict export, no self-elevation, last-super-admin protection. Exceptional customer document access only explicit ticket/reason, scoped records/actions, approval/consent as required, short expiry and audit; default support sees metadata not invoice contents. No silent impersonation; preferably read-only scoped troubleshooting. All mutations have actor/target, reason, request ID, timestamp and redacted before/after values in append-only audit. No passwords, raw provider keys, session tokens, bank details or prompt contents displayed.

### Admin pages and actual functionality

- `/admin`: real platform KPIs: total users/workspaces, verified/active accounts, paid subscriptions, signup/activation trends, plan distribution, SaaS MRR/ARR estimate and churn, AI cost/usage, PDF/email failures, jobs/webhook health, support queue when delivered. Define denominator/time window and currency; MRR normalized recurring subscription value excluding taxes/one-off fees, ARR MRR×12 estimate, not guaranteed revenue. Customer invoice amounts never platform revenue. Test reconciliation to subscription records/provider; exclude sandbox/test tenants. Drilldowns with same filters, empty/loading/error states.
- `/admin/users`, `/admin/users/[id]`: search approved fields/status/verification/created/last activity; user metadata and workspace count, active sessions revoke, suspend/reactivate with reason and actual next-request denial; trigger standard password reset/verification through approved delivery only; no known password assignment. Recent auth for sensitive edits; privacy request link, audit. Do not delete legally retained records on account suspend.
- `/admin/workspaces`, `/admin/workspaces/[id]`: metadata, owner/membership/profile counts, plan version, usage buckets, subscription status, account history; suspend/reactivate or approved entitlement override reason/expiry; keep tenant history and authorized access according to policy. No default document browser or global download. Auditable scoped operational retry for document failures only.
- `/admin/plans`, `/admin/subscriptions`, `/admin/billing`: versioned catalog management, provider price mapping and preview, search/filter subscription states, billing history, mismatch reconciliation, authorized refund/adjustment workflow for SaaS fees (sandbox first), actual provider event and status. Prevent unsupported published features, avoid destructive edits; no mutation of customer invoice amounts.
- `/admin/ai`: counts by provider/model/workspace/time within scope, success/failure, latency, token/cost estimates, rate policy, quota, prompt version metadata, provider health, safe configuration references and kill switch. No raw prompts/secrets unless narrowly approved policy; rotate keys via secret manager not UI plaintext. Track actual costs vs estimates, error redaction.
- `/admin/jobs`, `/admin/webhooks`, `/admin/system`: queue lag/depth, attempts, status, dead-letter, health/readiness, provider event IDs and redacted metadata, actionable errors; safe requeue/replay with idempotency and reason, recheck feature/permission/current state. Restrict raw payload access; no arbitrary SQL/commands or unsafe replay of ambiguous external sends/charges. Monitor worker heartbeat, outbox backlog and DB pool; redact credential URLs.
- `/admin/audit`: filter actor/object/action/date/workspace with permitted scope; view safe before/after, request ID, append-only; export authorized subset, never edit/delete log through UI. `/admin/staff`: invite, assign role below authority, MFA enforcement, revoke access, last-admin protection, recent auth and audited actions. `/admin/feature-flags`: environment/workspace/cohort scope, deterministic rollout, expiry, kill switch, preview; backend and UI share same gate; no enabling unreleased tier accidentally.
- `/admin/settings`: approved safe defaults, currency/country availability, legal document versions, maintenance banner, provider configuration status references, high-risk change approval. Never expose env secrets or permit arbitrary endpoint injection. `/admin/privacy-requests`: intake access/export/correction/deletion, identity verification, case status/assignment, retention/legal hold decision, restricted private export, expiry, audit. Legal retention may prevent deletion of fiscal records; do not claim automatic full deletion. Implement actual export/decision execution per approved policy before launch. Separate privacy workflows from marketing opt-out.
- `/admin/templates`, `/admin/content`, `/admin/notifications`: basic versioned system template and legal/help content publish as approved; rich content sanitized, old issued documents pinned. Optional bulk announcements/segmentation/schedules in Phase 12, opt-in where required, preview and approval, no mass send without authorization. `/admin/support`, `/admin/sales`, `/admin/customer-success`, advanced `/admin/reports` Phase 12; foundations/nav only if implemented, never fake dashboard figures.

### Service and test gates

Use explicit admin endpoints from PRD, scoped typed permissions, existing staff/audit/feature flags/config/webhooks/jobs/privacy entities; add only justified migrations. ADMIN-01 support tries billing refund, issued invoice mutation and unauthorized doc access -> denied; staff MFA missing -> deny; viewer export/role change deny; last admin protected; workspace owner cannot access staff endpoints. Verify user suspension and session revocation, plan version preserves existing contracts, usage override expiry, role changes take effect, replay idempotent, logs redacted, platform metrics match records. PRIV-01 test scoped export and legal hold workflow. Browser role-specific views, filters, actual allowed mutation and audit, unauthorized direct URL, responsive admin. Exit: secure operational console with real metadata/metrics and tested least privilege; incomplete P1 modules feature-gated, legal policies pending are launch blockers.

## 15. Phase 11 — P0 hardening, QA and production readiness checkpoint

**Priority:** P0 gate. **Mapping:** all core client IDs, PRD §19–23, all P0 tests. This phase does not authorize live deployment; it creates evidence and resolves mandatory launch blockers.

### Full regression and acceptance scenarios

Create isolated test environment using actual PostgreSQL/Redis, migrations from empty and upgrade from Phase 1/current schema, isolated object storage and provider sandbox. Test all requirement IDs and roles. E2E journey: register/verify -> onboarding -> profile/client/catalog -> manual and AI prompt draft -> exact preview/tax confirmation -> issue unique immutable invoice -> PDF -> scoped public link and sandbox email -> partial/full/reversal -> dashboard/exports -> Starter quota -> sandbox paid upgrade and entitlement -> admin authorized support and audit -> privacy request. Validate mobile, keyboard, screen reader semantics, refresh persistence, error states, race conditions and network/worker failures. Test future tier controls not visible or purchasable prematurely. Include real browser evidence with actual expected/observed results, not only snapshots. Re-run FIN-01–05, AUTH-01, TEN-01–02, AI-01–03, DOC-01–02, EMAIL-01, PAY-01–02, SUB-01–03, REPORT-01, ADMIN-01, OPS-01, PRIV-01, UX-01, SEC-01. Expanded coverage: tax mode, date zones, draft version conflicts, malformed decimals, currency separation, stale permissions, signed URL expiry, provider callback failures. Document coverage gaps and tests not run. No weakening tests to make pipeline green.

### Security and privacy review

Threat model with controls/evidence: IDOR/BOLA across every endpoint and cache/job/object/export, privilege escalation/last owner/staff MFA, CSRF/origin, XSS/sanitization, SQL injection, upload MIME/content/path traversal/SSRF, share-token leakage/noindex/no-store, brute force/credential stuffing/rate limit, session fixation/replay, webhook signature/replay/out-of-order, prompt injection, quota bypass/concurrency, financial tampering, sensitive logs and monitoring. Verify dependency advisories and supported runtime; patch critical/high issues with regression tests. CSP/security headers and HTTPS/secure cookies validated in staging; secrets gitignored and redacted, secret scan including history as appropriate. Database credential previously exposed: rotate only with authorization and coordinate clients, verify restricted external access/firewall, TLS and least privilege; no production launch until resolved. Encrypt backups/object storage and evaluate high-risk field encryption. No real card storage. Staff access policy, audit retention, incident/breach response, vendor/subprocessor review, controller/processor responsibilities, DPA, data retention/legal holds, privacy access/correction/export/deletion, international transfers and regions approved. Legal texts not invented; qualified review required. Do not claim GDPR certification or universal EU tax compliance.

### Financial and jurisdiction gate

Obtain exact launch jurisdictions (US plus named European countries), seller/legal entity and customer type assumptions, invoice mandatory fields/numbering/tax rules/rounding/credit notes/retention, local structured e-invoicing mandates and tax treatment wording. Build country enablement matrix with implementation evidence and qualified review. Configurable tax calculator is not comprehensive tax determination. PDF may not satisfy country electronic invoice obligations; disable unsupported locale or implement approved required module before launch. Confirm credit correction/void/refund policies; move Phase 12/13 features forward where required. Subscription taxation/payment merchant eligibility separate. Confirm client pricing, free AI/paid limits, data handling, branding, support/SLA and plan availability. Do not mark client acceptance without actual approval.

### Performance, reliability, monitoring and deployment

Benchmark against realistic isolated dataset and target workload, not production PII. PRD targets proposed: ordinary auth read p95 <500ms, non-provider mutation p95 <800ms, public LCP p75 <2.5s, AI draft p95 <15s, standard PDF p95 <10s, dispatch p95 <60s (external delivery excluded), 99.9% monthly availability goal; not existing measurements. Load example 1k workspaces, 100k invoices, 50 concurrent active sessions; document hardware/DB pool/data shape/results, query EXPLAIN/indexes, pagination, N+1, cache tenancy, queue/backpressure, bundle/perf. Record failure or changed target for approval rather than claim SLA. Use separate worker with durable outbox, retry/dead-letter, safe restart. Test Redis outage, provider outage, stuck PDF/email, delayed webhook, DB unavailable/readiness, no duplicate side effects. Monitoring: request IDs, redacted structured logs, traces, error rate/latency, pool, queue lag, webhook delay, AI cost, PDF/email failures, billing drift, alerts and runbooks.

Validate actual Docker build/run on Docker-enabled environment; Phase 1 lacked CLI, static files not enough. Pin compatible supported Node LTS and lockfile, use non-root minimal containers where possible, health/readiness probes, resource limits, separated web/worker, CI test gates, HTTPS/custom domains, env-injected internal DB, controlled migration release job, rolling/rollback strategy. Staging and production DB/bucket/Redis/Stripe/email secrets separate. Confirm backup schedule and encrypted PITR/restore drill, test recovery to isolated database, object versioning, proposed RPO 24h max (prefer 15min with PITR) and RTO 4h pending approval; record actual recovery metrics. Document setup, migrate/seed/start/worker commands, rollback compatible code, backup/restore, secret rotation, provider webhook/domain/SPF/DKIM/DMARC setup, incident response, staff bootstrap, feature kill switches and ownership. No production deployment until authorized.

### Release readiness gate

All mandatory P0 tests pass; no critical/high unresolved security issue; actual approved providers configured and sandbox verified, live mode separately authorized; credential exposure resolved; jurisdiction/legal/privacy/merchant approval; customer UAT and signed scope; production runtime and recovery verified. Professional cannot be sold without branded templates/AI/analytics. Business requires Phase 12 benefits; Enterprise requires contract and delivered Phase 13 integration/approved SLA. Explicitly record release flag matrix and which tiers/countries enabled. If blocked, report exact gate and safe next work, not `100% production ready`. Proceed to Phase 12/13 development if independently safe; do not confuse phase progression with launch permission.

## 16. Phase 12 — Commercial expansion: team, profiles, advanced branding, reporting, reminders, support, sales and success

**Priority:** P1; Business tier commitments become release gates. **Mapping:** C-04, C-09–C-11, C-14; FR-012, FR-034, FR-052, FR-071, FR-090–092 and PRD §15. Preserve Phase 2 foundations and avoid duplicate functionality. Sales/customer-success CRM is proposed operational scope, not explicitly required by client; implement only if approved, or integrate an approved external CRM.

### Team seats and profile-level access

`/w/[id]/team`, `/team/roles`, `/invite/[token]`: member table name/email/role/status/profile scope/last activity, active and pending counts/seat limit, invite modal, resend/revoke/expiry, accept verified matching email, role assignment, profile scope picker, suspend/remove, transfer ownership and audit. Invites high-entropy hashed single-use token, scoped workspace/role/expiry, verified recipient, no unsafe reuse or privilege escalation. Transactionally reserve seat on invite if approved; accept/revoke/expire/retry updates exactly once; concurrent invites cannot exceed entitlement. Remove/revoke invalidates access on next request incl. queued work, exports and downloads. Owner complete workspace, admin can manage below own authority; Finance issue/payment/report only scoped profiles; Member clients/drafts/AI only scoped; Viewer read only scoped, export disabled default. Owner/billing permission explicit; custom role designer only if approved Enterprise. Transfer requires recent auth, accepted eligible member and transaction; last owner cannot remove self. Downgrade preserves legally retained history and allows controlled selection/disable new capacity; never delete invoices. Multi-profile switcher, profile-filtered lists/reports and assigned data scope from Phase 4; Business actual multiple profile/seat entitlement before sale. Browser two members/roles, invite acceptance, scope change, revoke and downgrade, negative direct API and worker tests.

### Branded templates, corrections and bulk workflow

`/templates`, `/templates/[id]`: approved template gallery, preview A4/Letter/draft data, logo/colors/font selection/approved fields/footer, accessible customization controls and plan gates. Save tenant version, default per profile, duplicate/archive, preview before issue; version pinned immutable, template update never modifies old issued PDF. Global admin template publish/unpublish affects new selections only; safe sanitization/no executable markup. Professional basic branding delivered earlier; verify advanced templates if promised. Credit notes if deferred and approved: list/detail/new from original invoice, remaining creditable item/tax, reason/date, own sequence, exact totals, issue PDF/secure share, allocation and balance update; partial/full credits, refund separate, concurrent credits cannot exceed allowed value; original immutable. Implement CSV import client/catalog with bounded file, header mapping, preview, validation and duplicate suggestions, explicit commit mode/row errors, formula injection protection; bulk allowed export/reminder/download with per-item outcome, no unsafe bulk deletion or issuance. Jobs/private expiring artifacts and role gates. Audit actual mutations.

### Advanced reporting and priority support

`/reports` tabs: aging buckets current/1–30/31–60/61–90/90+ by as-of date and profile timezone, client balances, invoice register, tax breakdown by code/rate/period, collections/payment methods, profile comparison in same currency, status/monthly trends. Explain metrics and tax inclusivity, no silent FX, filter by date/profile/client/currency/status and export CSV/PDF with basis/timestamp. Drilldowns and reconciliations same canonical ledger; role/plan guard on every report/export. Large jobs queued and private. Test aging boundaries, historical as-of event timing, credits/reversals/void, mixed currencies, scoped member view and aggregate consistency. Advanced reporting must actually deliver advertised Business value; no chart-only fake dashboards.

`/support`, `/support/[ticketId]`: subject/category/priority/message/private attachments, status open/in progress/waiting/resolved/closed, assignment, threaded replies, timestamps, notifications and history. Validate attachment size/content and signed retrieval, rate limit, no other user's tickets. Platform `/admin/support`: scoped queue/search/filter/assignment, internal note distinct from customer reply, approved priority by plan, response workflow and audit. Priority support must have real operator process; SLA only if approved staffing/contract. Support can see metadata and ticket content, not unrestricted invoice financial contents. If troubleshooting access needed, Phase 10 scope/expiry/reason/approval workflow. Browser ticket -> assigned agent -> reply -> notification -> resolution/reopen; permissions and attachments tested.

### Scheduled payment reminders (roadmap/P1)

`/reminders` and per-profile settings: opt-in schedule days before/on/after due (e.g. -3/0/+7 proposed), timezone, enabled/template/recipient, preview, next run, history, pause per invoice and manual send confirm. Scheduler selects eligible issued nonvoid outstanding invoices with valid recipient, consent/policy, enabled profile/rule, correct local date; unique `(invoice,rule,scheduledOccurrence)` and durable job, recheck balance/status/permissions/recipient/suppression before actual dispatch. Paid/void/draft/blocked bounced or revoked recipients skipped; do not spam, rate cap and quiet policy if approved. Retry transient with idempotency; ambiguous provider outcome reconcile, no duplicate email. Editing schedule changes future runs only, no retroactive spam. Mark sent/skipped/failed reasons accurately, manual retry allowed. Test timezone/DST, same schedule duplicate, concurrent payment before send, disabled rule, paid invoice, bounce and worker restart. Real sandbox email evidence; no live unsolicited sends.

### Sales and customer success (proposed operator scope)

`/admin/sales`: incoming enterprise/contact leads from actual forms, company/contact/consent source, stage new/qualified/demo/proposal/won/lost, owner, expected value and currency optional, notes/tasks, next follow-up, activity, lost reason. Search/filter/paginate, assign, authorized stage transitions, conversion/handoff to workspace/contract only with approved mapping and consent; never create paid subscription automatically from stage. No fabricated pipeline, no user invoice data. Separate currencies for pipeline values. `/admin/customer-success`: actual activation funnel verified signup -> onboarding -> first issued invoice, cohorts/last activity/plan usage/status/support history; assigned owner, onboarding checklist, outreach notes, next task, outcome, churn-risk signals clearly heuristic and based on allowed metadata. No monitoring raw customer prompts or invoice contents. Role-scoped access and audit; outbound communication needs approval and consent. Enterprise dedicated onboarding and SLA require approved operational commitments, not just dashboard labels. `/admin/notifications/content/reports`: approved announcements/segmentation with consent, draft/preview/scheduled publication, versioned help/template content, report exports, delivery health; no unsolicited bulk sends. If client declines internal CRM, mark DEFERRED_APPROVED and use agreed integration/workflow.

### Gate and tests

Re-run tenant, subscription, document, ledger and admin tests. Add TEAM seat race, invite replay/revocation, scope leakage through aggregate/export/AI/worker, last-owner, role escalation; TEMPLATE historical hash; CREDIT exact and concurrent allocation; REMINDER idempotency, timezone, paid skip and retry; SUPPORT ticket isolation and attachment safety; SALES/SUCCESS role and true metric/consent tests if approved. Actual browser journeys across desktop/mobile roles. Business plan cannot become purchasable before actual profile/team, priority support and reports delivered; publish catalog version only after all advertised benefits pass and approval. Exit: commercial features verified, optional CRM scope and provider blockers documented, Phase 11 release gates re-run for new modules.

## 17. Phase 13 — Advanced integrations, international expansion and scale

**Priority:** P2/approved enterprise contract or country-specific launch dependency. **Mapping:** C-11, C-13–C-15; FR-061, FR-050–051, FR-071, PRD §17 and §19. Do not equate roadmap with contracted features. Obtain merchant/country/vendor/client decisions before activation, feature-gate independent modules and implement only approved integration targets.

### Online invoice collection and merchant onboarding

Use separate Stripe Connect (proposed) integration from SaaS Stripe Billing. `/settings/integrations` and business profile merchant setup: eligible seller onboarding via hosted provider, correct country/entity/merchant capability/KYC status, mapping per legal business profile, connection pending/restricted/active/disconnected, refresh/retry, approved payout/refund/dispute responsibilities and fee disclosure. Never collect sensitive KYC/card details in app unless approved compliant provider flow. Verify supported countries and business model with provider; no platform custody or unsupported guarantee. Public `/i/[token]` shows Pay only if active merchant, issued nonvoid invoice, allowed share scope, currency supported and positive authoritative balance. POST checkout calculates amount/currency/server-side, validates merchant account and invoice reference, creates hosted payment with idempotency, approved URLs; redirect not proof of payment. Partial payment only approved policy. Signed Connect webhook with separate secret, account identity/capability check, event dedupe and transaction uniqueness; canonical provider state verified, payment ledger/allocation recorded exactly once, receipt and balance update, manual/provider source distinct. Handle checkout expired/canceled/failed/pending, refunds, disputes, disconnect, settlement/payout separate. Race manual and online payments: record actual provider event and quarantine/flag overpayment or mismatch for authorized reconciliation, never discard actual funds or mark invoice paid blindly. Refund/dispute effects on receivable via approved ledger policy; no silent mutation. Reconciliation job and admin role-safe overview; sandbox actual hosted checkout, signed events, mismatched account, duplicate/out-of-order, refund/dispute/reversal and concurrent settlement tests. No live charge without authorization.

### Recurring invoices and quotes (proposed expansions)

`/recurring`: create schedule from validated draft template/profile/client/currency/terms/line defaults, frequency/start/end/timezone/next run, preview, pause/resume/cancel/history. Default generate reviewable draft, do not auto-issue/send unless client explicitly approves automation, tax/date/recipient rules and consent; use per-occurrence idempotency, quota check and current permission/profile status, no duplicate on worker restart, skip/mark failure if plan expired. Editing changes future occurrences only, past issued documents immutable. Define DST/month-end and missed-run policy, no flood catch-up. `/quotes`: draft estimate with clear non-invoice numbering/status, client/line items/validity/terms, share PDF/portal if approved, accept/decline/expire event with safe identity and token scope, convert once to invoice draft with fresh invoice number only on issue, no payment copied. Audit, exact calculation and retention policy. These features are proposed, not client brief launch commitments; no hidden creation/charges. Test repeated occurrence, pause, quota, timezone, expiry, double conversion and tenant security.

### Enterprise API and outbound webhooks

`/settings/api`: scoped API keys, label, expiry, creation, one-time reveal, rotation/revoke, last used, rate quota, audit; store hash not plaintext, prefix identifier for lookup, no key logging. API versioned `/api/v1`, OpenAPI contract/examples, standard errors, pagination, decimal strings, idempotency for issue/payment/send, workspace/profile and explicit scopes, no arbitrary model CRUD. Server enforces actual enterprise contract/feature entitlement, scopes and rate limits; no workspace privilege escalation. `/settings/integrations/webhooks`: allowed event types (invoice issued, payment recorded, status etc. approved), verified destination, secret rotation, signed timestamp/event ID payload, retry/dead-letter, delivery history and test event. SSRF defense: restrict schemes, block private/link-local/metadata/internal addresses and redirects/DNS rebinding, validate egress at dispatch, no arbitrary untrusted fetch. Minimal payload/PII, tenant-scoped, idempotency and recipient retry contract, recheck revoked keys/webhooks. Test cross-tenant API key, expired/revoked/rotated key, wrong scope, rate abuse, signature/replay, malicious URL, duplicate delivery and audit. Enterprise API access not marketed until verified and agreed documentation/SLA/onboarding available.

### Accounting/banking ecosystem integrations

Select only approved providers with documented business use case, authorization scopes, sandbox, data agreement and customer consent. OAuth/merchant linking with secure state/PKCE where appropriate, encrypted server-side token storage and rotation/revocation, least scope. Map client/invoice/payment/tax/currency identifiers explicitly, sync direction and source-of-truth policy, external IDs/idempotency, preview, manual reconciliation for conflicts, retry/rate limits, sync status/error and disconnect. Do not silently overwrite immutable issued documents or deduplicate based on ambiguous names. Banking data only approved read/allowed actions; no automatic fund movement or tax filing unless separate approved project. Test sandbox data mapping, retries, duplicate IDs, revoked access, partial failure and tenant boundaries. Integration-specific PRD and client approval required before promising provider support.

### Country, currency, localization and e-invoicing

Maintain a country matrix: legal invoice fields, numbering, tax modes, currency decimal precision, dates/language, VAT/tax IDs and special wording, correction/retention, mandatory electronic invoice format/transmission, merchant eligibility and qualified review. Add locale via explicit server feature gate, i18n message catalogs and professionally reviewed translations; document font/glyph tests, A4/Letter and local formatting. New currencies from approved registry, no silent exchange rate conversion, separate subscription currency. If optional reporting FX: source/timestamp/base/quote/direction/rate, historical reproducibility and disclosure, never change issued currency or historical totals. Implement approved structured e-invoice schema/validation, delivery network/provider status and acknowledgment/retry, immutable version and error workflow where legally required; PDF alone not sufficient. No broad US/EU/global compliance claims. Test country-specific golden documents, minor units, localization, tax/exemption/reverse-charge notes, date/numbering and e-invoice validation against approved rules; qualified signoff required. Keep unsupported countries disabled.

### AI insights, scaling and final enterprise readiness

Optional descriptive insights use only authorized, deterministic aggregate data; identify collection trend, overdue exposure, client concentration, estimated cash flow with explicit assumptions and uncertainty. No financial advice marketed as guaranteed, no autonomous payments/tax decisions, no cross-tenant access. Show source metrics/date range/currency and drilldowns; verify AI outputs grounded, fallback numeric reports without AI, cost and privacy controls from Phase 6. Smart reminder suggestions require user approval before sends. Scale based on measured bottlenecks: query indexes/pagination, DB pool, worker concurrency/backpressure, tenant-aware caches, queue monitoring, export batching, load and recovery drills, feature rollout/kill switch, API quotas. Do not add microservices merely for appearance. Enterprise onboarding, support process, contract-specific entitlements/API/integrations and SLA reviewed by product owner; no unsupported availability claim.

### Gate and tests

For each approved module maintain separate implementation/test evidence and release flag. Actual approved provider sandbox, signature and reconciliation tests, accounting/data mapping, API security/SSRF, recurring/quote idempotency, currency/jurisdiction validation, localization/structured document tests, load/security regression and user acceptance. Re-run Phase 11 launch gates for every newly enabled country, integration or tier. Unapproved roadmap modules marked DEFERRED_APPROVED only with actual approval, or BLOCKED/NOT_STARTED otherwise. Exit: approved Phase 13 scope verified; all unresolved regulatory/vendor/operational dependencies explicitly listed. Do not equate a completed roadmap document with a finished or globally compliant product.

## 18. Final delivery checklist and product-owner signoff

Before handoff, provide the actual Git commit(s), migration ledger, env template with placeholders, architecture/permission/API/calculation docs, deployment/runbook, backup and restore evidence, CI/test logs, browser evidence, role/feature/tier/country matrix, provider modes, privacy/legal approvals, known bugs and pending decisions. Report each client ID C-01–C-15 with status and proof, not just phase titles. Check all 14 phases and distinguish verified core, commercial P1, and optional approved roadmap. Verify client requirements against actual user workflows, not number of tables/pages. Product owner signs off scope and acceptance; financial/legal/merchant experts sign off their domains. Do not promise production launch or 100% compliance until actual gates pass. Keep secrets outside repository and this playbook.

## Appendix A — Original Master PRD (verbatim reference)

The following is the previously supplied `PromptToInvoice-Master-PRD.md` reproduced unchanged. Its requirement IDs, original details, scope labels and technical references remain the reference for all phases. Earlier proposed decisions remain provisional. The operational safety and phase-gating instructions above clarify implementation, not expand client commitments silently.

---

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
