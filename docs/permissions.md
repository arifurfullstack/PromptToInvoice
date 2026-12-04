# PromptToInvoice — Roles, Permissions & Access Control Matrix

Version: 1.0 | Deny-by-Default Authorization Policy

## 1. Core Principles
1. **Deny by default**: Every API route, Server Action, and background job must explicitly verify a required permission.
2. **Separation of concerns**: Workspace roles and Platform Admin staff roles are completely separate tables and authorization domains. A workspace `OWNER` has zero platform admin privileges; a platform `SUPPORT` agent has zero default access to tenant invoice contents.
3. **Profile-level scoping**: `FINANCE`, `MEMBER`, and `VIEWER` roles can be restricted to specific `business_profiles` via `member_profile_access`.
4. **Last-owner / last-super-admin protection**: The system rejects any mutation that removes or demotes the last active `OWNER` of a workspace or the last active `SUPER_ADMIN` of the platform.
5. **Recent authentication & MFA**: Sensitive mutations (ownership transfer, workspace deletion, payment instruction edits, staff actions) require recent authentication; Platform Staff require MFA.

## 2. Workspace Role Permission Matrix

| Permission Key | OWNER | ADMIN | FINANCE | MEMBER | VIEWER |
|---|:---:|:---:|:---:|:---:|:---:|
| `workspace.manage` (settings, archive, delete, transfer) | Yes | No | No | No | No |
| `billing.manage` (plan, checkout, portal) | Yes | Delegated | No | No | No |
| `members.manage` (invite, roles, remove below own rank) | Yes | Yes | No | No | No |
| `profiles.manage` (CRUD business profiles, defaults) | Yes | Yes | Scoped | No | No |
| `clients.read` / `catalog.read` | Yes | Yes | Yes | Scoped | Scoped |
| `clients.write` / `catalog.write` | Yes | Yes | Yes | Scoped | No |
| `invoices.draft.write` / `ai.generate` | Yes | Yes | Yes | Scoped | No |
| `invoices.issue` / `invoices.send` / `invoices.void` / `credit_notes.issue` | Yes | Yes | Scoped | No | No |
| `payments.record` / `payments.reverse` | Yes | Yes | Scoped | No | No |
| `reports.read` | Yes | Yes | Scoped | Assigned | Scoped |
| `reports.export` | Yes | Yes | Scoped | No | No |
| `audit.read` | Yes | Yes | No | No | No |

*P0 launch ships with `OWNER` supporting all workspace capabilities; P1 activates multi-user invitations and granular team roles.*

## 3. Platform Admin Role Matrix (Separate Domain)

| Staff Role | Scope | Customer Invoice Content Access |
|---|---|---|
| `SUPER_ADMIN` | Staff roles, plan catalog, system config, emergency audited actions | None by default (requires ticket + scoped break-glass + audit) |
| `BILLING_ADMIN` | SaaS subscriptions, platform fee refunds, Stripe reconciliation | None |
| `SUPPORT` | Account metadata, onboarding status, support tickets, usage stats | None by default |
| `SALES_ADMIN` | Inbound enterprise leads, sales pipeline, onboarding handoff | None |
| `SECURITY_OPS` | Audit logs, webhook/job monitoring, incident response, session revocation | None |
| `AUDITOR` | Read-only operational metrics and audit logs | None |

## 4. Public Client Portal Token Scope (`/i/[token]`)
- Cryptographically random high-entropy token stored as SHA-256 hash (`share_tokens.token_hash`).
- Authorizes read-only access strictly to the single linked issued invoice's customer-facing snapshot, PDF download, and (if payment exists) receipt.
- Never exposes internal notes, other invoices, client lists, or workspace metadata.
- Supports expiration, revocation, regeneration, and rate limiting.
