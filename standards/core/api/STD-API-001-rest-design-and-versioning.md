---
id: STD-API-001
title: REST API Design, Pagination, and Versioning
domain: api
layer: core
stacks:
  - all
status: active
version: 1.1.0
severity: must
extends: []
applies_to:
  - api
  - rest-api
  - backend
  - openapi
owner: architecture-guild
last_reviewed: 2026-12-22
---

# STD-API-001: REST API Design, Pagination, and Versioning

## 1. Purpose & Context

Consistent, predictable HTTP APIs lower integration friction across web frontends, mobile/client apps, backend services, and external partners while enabling contract-first testing and safe evolution without breaking consumers.

## 2. Scope

- **Applies to:** All internal and external HTTP/REST APIs.
- **Out of scope:** Binary RPC protocols (e.g., gRPC) and asynchronous event-broker payload contracts (governed by dedicated messaging/RPC standards when introduced).

## 3. Rules

- **R1 (`MUST`):** Design APIs **contract-first** using OpenAPI 3.1 (or 3.0.x where tooling requires) stored in version control as the authoritative interface specification.
- **R2 (`MUST`):** Use lowercase, plural, `kebab-case` nouns for resource URIs (e.g., `/api/v1/customer-orders/{orderId}`). Avoid RPC-style verbs in paths unless modeling an explicit non-CRUD state-transition action sub-resource (e.g., `POST /api/v1/customer-orders/{orderId}/cancel`).
- **R3 (`MUST`):** Follow HTTP method semantics and accurate status codes (RFC 9110):
  - `GET` (safe, idempotent) -> `200 OK`
  - `POST` (create/action) -> `201 Created` (with `Location` header) or `202 Accepted` (async)
  - `PUT` (full idempotent replace) / `PATCH` (partial update) -> `200 OK` or `204 No Content`
  - `DELETE` (idempotent removal) -> `204 No Content` or `200 OK`
  - Client errors -> `400`, `401`, `403`, `404`, `409`, `422`, `429`; Server errors -> `500`, `502`, `503`, `504`.
- **R4 (`MUST`):** Paginate every unbounded collection endpoint with explicit bounds (recommended default `20`, hard maximum cap `<= 100`) and return consistent pagination metadata using one of two canonical styles:
  - **Offset pagination** (small/moderate datasets): query params `page` (1-indexed, default `1`), `size` (default `20`, max `100`), optional `sort` (`field,asc|desc`); response envelope `{ "items": [...], "pagination": { "page": 1, "size": 20, "totalItems": 145, "totalPages": 8 } }`.
  - **Cursor pagination** (large/high-churn datasets): query params `cursor` (opaque token), `limit` (default `20`, max `100`); response envelope `{ "items": [...], "pagination": { "limit": 20, "nextCursor": "...", "hasMore": true } }`.
- **R5 (`MUST`):** Support an `Idempotency-Key` header on non-idempotent write endpoints whose duplication causes financial, inventory, or external side effects, with full idempotency semantics:
  - **Scope & fingerprint:** Scope each key to `(authenticated caller/tenant, HTTP method, normalized endpoint path)` and persist a cryptographic hash (fingerprint) of the canonical request payload.
  - **Identical replay:** When the same key and identical payload fingerprint arrive after completion, return the original stored HTTP status and response body without re-executing side effects.
  - **Payload conflict:** When the same key is reused with a different payload fingerprint, reject with `409 Conflict` (or `422 Unprocessable Content`) and a stable RFC 9457 error code (`IDEMPOTENCY_KEY_CONFLICT`).
  - **Concurrent in-flight requests:** If a duplicate request with the same key arrives while the first is still executing, reject with `409 Conflict` (with `IDEMPOTENCY_REQUEST_IN_PROGRESS` and optional `Retry-After`) or safely serialize—never execute duplicate side effects.
  - **Retention duration:** Document and configure a bounded key retention TTL per domain (recommended default `>= 24 hours`).
- **R6 (`MUST`):** Version public APIs explicitly by major version (`/api/v1/...`). Additive/minor changes MUST remain backward-compatible without bumping the major version ([STD-API-002](STD-API-002-api-error-contract-and-compatibility.md)).
- **R7 (`SHOULD`):** Use `camelCase` JSON property names consistently across request/response payloads and ISO-8601 UTC strings (`2026-12-22T04:15:30Z`) for timestamps.

## 4. Examples

### Good

```http
POST /api/v1/customer-orders HTTP/1.1
Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d
Content-Type: application/json

{
  "customerId": "cust_123",
  "currency": "USD",
  "items": [{ "sku": "SKU-01", "quantity": 2 }]
}
```

```json
{
  "items": [{ "id": "ord_101", "status": "CONFIRMED", "createdAt": "2026-12-22T04:15:30Z" }],
  "pagination": { "page": 1, "size": 20, "totalItems": 1, "totalPages": 1 }
}
```

### Bad

```http
POST /api/getOrderList?pageSize=999999   # Violates R2 (RPC verb), R3 (POST for read), R4 (unbounded pageSize)
```

## 5. Verification & Enforcement

- **Automated / CI:** OpenAPI linting (e.g., Spectral) verifying URI naming, status codes, pagination bounds, and security schemes; contract tests verifying idempotency replay, payload mismatch (`409`), and concurrent request safety.
- **Code Review / AI Check:** Verify OpenAPI spec matches implementation, pagination uses a canonical envelope with max cap `<= 100`, and side-effecting writes enforce full R5 idempotency semantics.
- **Acceptance Criteria:**
  - **PASS:** Authoritative OpenAPI spec exists and matches code (R1); URIs and HTTP status codes comply (R2, R3); all list endpoints enforce bounded canonical pagination (R4); critical writes implement scoped `Idempotency-Key` with replay, conflict, concurrency, and documented TTL (R5); major versioning is explicit (R6).
  - **FAIL:** Missing OpenAPI contract, unbounded collection query, RPC-style CRUD URI, or `Idempotency-Key` header accepted without payload fingerprint/conflict/concurrency handling.

## 6. References

- Related Standards: [STD-API-002](STD-API-002-api-error-contract-and-compatibility.md), [STD-SEC-002](../security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-ARCH-001](../architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md)
- External: [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110)
