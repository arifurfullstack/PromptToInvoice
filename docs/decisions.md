# PromptToInvoice — Architectural Decision Records (ADRs) & Open Client Gates

## ADR-001: pnpm Workspace Modular Monorepo
- **Decision**: Use a `pnpm` monorepo with `apps/web`, `apps/worker`, and shared `packages/{config,db,domain,ui,email,pdf,testing}`.
- **Rationale**: Keeps web and background worker synchronized on one versioned Prisma schema and deterministic financial domain package without microservice overhead.

## ADR-002: Live PostgreSQL 18.7 + Prisma ORM + Non-Destructive Migrations
- **Decision**: Connect directly to the live PostgreSQL 18.7 database using Prisma ORM with `@prisma/adapter-pg` and `pg.Pool`. All schema changes use forward-only migrations (`prisma migrate deploy`).
- **Rationale**: Ensures real persistence from Phase 1, eliminates drift between mock and production schemas, and protects live data from accidental resets.

## ADR-003: Next.js Native Turbopack + Vite for Isolated UI Only
- **Decision**: `apps/web` uses Next.js App Router with its native Turbopack bundler. Vite is installed exclusively inside `packages/ui` for Storybook component development.
- **Rationale**: Matches PRD Section 2.1 constraints and avoids maintaining a second production SPA.

## ADR-004: Unified Identity + Dual RBAC Domains
- **Decision**: Use Better Auth with the Prisma adapter (Phase 2) for authentication, sessions, email verification, and MFA. Enforce workspace/profile RBAC and separate platform staff RBAC centrally in `packages/domain`.
- **Rationale**: Prevents duplicate user tables while guaranteeing strict separation between tenant owners and platform operators.

## ADR-005: Provisional Launch Defaults (Pending Client Signoff — PRD Section 25)
The following PRD proposals are adopted as provisional defaults and stored in database-driven configuration/catalogs so they can be updated without code changes:
1. **Launch Currencies**: `USD` and `EUR` (2 minor units).
2. **Plan Catalog**:
   - `starter`: Free (\$0/mo), 5 issued invoices/month (UTC calendar reset), 1 business profile, 1 seat, 10 AI generations/month.
   - `professional`: \$15/mo, unlimited issued invoices (subject to anti-abuse controls), 1 business profile, 1 seat, 100 AI generations/month.
   - `business`: \$39/mo, unlimited issued invoices, 5 business profiles, 5 seats, 500 AI generations/month. *(Commercial sale gated on Phase 12 team/multi-profile delivery.)*
   - `enterprise`: Custom contract pricing and limits.
3. **Past-Due Billing Grace Period**: 7 days before transitioning workspace to read-only historical access.
4. **Calculation Policy**: `1.0.0` (line-level `ROUND_HALF_UP`, largest-remainder document discount allocation).
5. **External Providers**: Stripe (Billing), Resend (Email), S3-compatible private bucket (PDF/Logos), OpenAI/Gemini via AI SDK. Features requiring missing credentials fail cleanly and are tracked as `BLOCKED` until credentials are provided.

## Open Client Decisions (Launch Gates)
- Target launch countries and country-specific EU e-invoicing / VAT compliance matrix.
- Legal review of Terms, Privacy Policy, Cookie Policy, and fiscal retention windows.
- Confirmation of AI provider DPA, prompt retention window, and token budget limits.
- Confirmation of Stripe Billing / Connect merchant country eligibility and fee model.
