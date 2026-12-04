# PromptToInvoice — Production Operations & Deployment Runbook

Version: 1.0 | Phase 11 Hardening Baseline

## 1. Environment & Network Topology
- **Development**: Connects to external PostgreSQL endpoint via gitignored `.env` (`DATABASE_URL` & `DIRECT_DATABASE_URL`).
- **Production (Docker Network)**: Inject internal PostgreSQL URL (`postgresql://prompttoinvoice:<ROTATED_PASSWORD>@webapp-prompttoinvoice-wpmlqr:5432/prompttoinvoice?sslmode=require`) via platform secret manager. Never fall back to public database port in production.
- **Processes**: Deploy `apps/web` (`Dockerfile.web`, port 3000) and `apps/worker` (`Dockerfile.worker`) as separate containers sharing the same PostgreSQL and Redis instances.

## 2. Mandatory Pre-Launch Security Actions
1. **Rotate Database Password**: A database password was previously shared in plaintext during setup. Rotate the `prompttoinvoice` PostgreSQL password, restrict external port `5439` via firewall/VPN, and enforce TLS (`sslmode=require`) before production traffic.
2. **Generate Production Auth Secret**: Set `BETTER_AUTH_SECRET` to a cryptographically random ≥32-byte value (`openssl rand -base64 48`). Production startup fails closed if shorter than 32 characters.
3. **Configure External Provider Secrets**:
   - AI Drafts: `OPENAI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`
   - Stripe Billing: `STRIPE_SECRET_KEY`, `STRIPE_BILLING_WEBHOOK_SECRET`, and map live Stripe Price IDs onto `plan_prices.provider_price_id`
   - Transactional Email: `RESEND_API_KEY`, `EMAIL_FROM` (with verified SPF/DKIM/DMARC)
   - Google OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
   - Private Object Storage: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`

## 3. Controlled Release & Forward-Only Migrations
```bash
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate:deploy   # Controlled release job — never use migrate reset or db push --force-reset
pnpm db:seed             # Idempotent system catalog seed
```

## 4. Health & Readiness Checks
- Liveness: `GET /api/health` → `200 { status: "ok" }`
- Readiness: `GET /api/ready` → `200 { status: "ready", database: { connected: true } }` (returns `503` if DB unreachable)

## 5. Backup, PITR & Restore Drill
- Enable encrypted automated daily PostgreSQL backups + WAL Point-In-Time Recovery (target RPO ≤ 15 min, RTO ≤ 4 hours).
- Conduct quarterly restore drills into an isolated staging database and verify `SELECT count(*) FROM invoices;` and migration checksums.

## 6. Staff Super Admin Bootstrap
Never hardcode admin passwords. Promote an existing verified + MFA-enabled user via audited SQL inside a maintenance window:
```sql
INSERT INTO staff_members (id, user_id, role_id, is_active, mfa_required, created_at, updated_at)
SELECT gen_random_uuid(), u.id, r.id, true, true, now(), now()
FROM users u, staff_roles r
WHERE u.normalized_email = '<approved-staff-email>' AND r.key = 'SUPER_ADMIN';
```
