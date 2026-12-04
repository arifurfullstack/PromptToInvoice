# PromptToInvoice — Security Audit & Threat Model (Phase 11)

Date: 2026-12-04

## 1. Threat Model & Verified Controls

| Threat | Control Implemented | Verification |
|---|---|---|
| **Cross-tenant IDOR / BOLA** | Every `/api/v1/workspaces/[workspaceId]/*` route calls `requireWorkspaceAccess` verifying active `Membership` + scoped `404` on mismatch. | `phase2-auth-tenancy.integration.test.ts` (`TEN-01`) |
| **Privilege Escalation** | Deny-by-default workspace RBAC + completely separate `staff_members` / `staff_roles` tables; last-owner protection. | `auth.test.ts`, real browser `/admin` denial for Workspace `OWNER` |
| **Credential Stuffing / Brute Force** | Sliding-window rate limiting (`429`) on login, register, forgot/reset password, MFA verify, contact, and AI generate. | `auth.test.ts` |
| **Password & Secret Exposure** | `scrypt` per-user salted hashes, SHA-256 hashed session/verify/reset/share/API tokens, AES-256-GCM encrypted TOTP secrets, recursive log redaction, `.env` gitignored. | `env.test.ts`, `auth.test.ts`, `git ls-files` |
| **Financial Tampering** | Server recalculates all invoice totals via `Decimal.js` + PostgreSQL `NUMERIC` + DB `CHECK` constraints + immutable issued snapshots + optimistic locking `version`. | `calculator.test.ts` (`FIN-01`, `FIN-02`), `database.integration.test.ts`, `phase5-8-invoice-payments.integration.test.ts` |
| **Webhook Spoofing & Replay** | Raw-body HMAC-SHA256 signature verification (`crypto.timingSafeEqual`) + unique `(provider, account_scope, external_event_id)` dedupe in `webhook_events`. | `/api/v1/webhooks/stripe-billing` |
| **Spreadsheet Formula Injection** | CSV exports neutralize leading `=`, `+`, `-`, `@` cells before quoting. | `/api/v1/workspaces/[w]/reports?format=csv` |
| **Share-Token & Portal Leakage** | High-entropy random tokens stored SHA-256 hashed, `noindex, nofollow`, zero internal notes exposed on `/i/[token]` or `/pdf`. | `/i/[token]`, `/pdf` |

## 2. Dependency Vulnerability Scan (`pnpm audit --prod`)
- **Initial scan (`next@15.3.1`)**: 48 vulnerabilities (4 critical, 19 high, 22 moderate, 3 low).
- **Patched scan (`next@15.5.29`)**: **0 critical**, 6 high, 2 moderate (remaining advisories: transitive `sharp <0.35.5` inside Next.js and `zod <4.6.6` major-version bump tracked for next dependency cycle).

## 3. Outstanding Production Security Blockers
1. **Database credential rotation & firewall**: Rotate live PostgreSQL password shared during initial setup and restrict external port `5439`.
2. **Dependency patch review**: Review `pnpm audit` results (specifically Next.js 15.3.1 → latest 15.x patch) before public launch.
3. **Docker container hardening**: Build and scan `Dockerfile.web` & `Dockerfile.worker` on a Docker-enabled host.
4. **Legal review**: Draft privacy, terms, and cookie policies require qualified counsel signoff before commercial launch.
