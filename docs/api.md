# PromptToInvoice — API & Service Contract Standards

Version: 1.0 | Base Path: `/api/v1`

## 1. Error Envelope
Every API error returns a deterministic JSON payload with zero stack traces:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable safe error message",
    "fieldErrors": { "currency": ["Unsupported currency"] },
    "requestId": "req_01..."
  }
}
```
Standard HTTP status mapping:
- `400` / `422`: Schema or domain validation error
- `401`: Unauthenticated
- `403` / `404`: Forbidden or tenant-scoped not found (never leak cross-tenant existence)
- `409`: Optimistic lock conflict, duplicate sequence, or idempotency key mismatch
- `429`: Rate limit or plan quota exceeded (includes `Retry-After` or quota reset metadata)
- `500` / `503`: Sanitized internal or dependency error

## 2. Serialization Standards
- **Money & decimals**: Always serialized as exact strings (e.g. `"1166.40"`), never JSON numbers.
- **Timestamps**: ISO-8601 UTC (`2026-12-04T12:00:00.000Z`).
- **Document dates**: ISO date-only strings (`2026-12-04`).
- **Pagination**: Cursor-based (`cursor`, `limit`, `nextCursor`, `hasMore`).

## 3. Idempotency Contract
Retry-sensitive mutations (`issue`, `send`, `payments`, `reverse`, `credit-notes/issue`, `billing/checkout`) accept an `Idempotency-Key` header. Keys are stored in `idempotency_keys` scoped to `(workspace_id, actor, operation, key)` with a SHA-256 request hash. Replays with the same hash return the original result; replays with a different hash return `409 IDEMPOTENCY_CONFLICT`.

## 4. Phase 1 Implemented Endpoints
- `GET /api/health` — Application liveness check (no DB dependency).
- `GET /api/ready` — Readiness probe verifying live PostgreSQL connectivity (`SELECT 1`) and plan catalog availability.
- `GET /api/v1/plans` — Returns published public subscription plans, active prices, and entitlements directly from PostgreSQL.
