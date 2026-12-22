---
id: STD-API-001
title: REST API Design, Pagination, and Versioning
domain: api
layer: core
stacks:
  - all
status: active
version: 1.0.0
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

Consistent, predictable HTTP APIs lower integration friction across frontend (Angular), mobile/game clients (Unity), and backend services (Java Spring Boot), while enabling contract-first testing and safe evolution without breaking consumers.

## 2. Scope

- **Applies to:** All internal and external HTTP/REST APIs.
- **Out of scope:** Binary RPC (gRPC) or asynchronous event broker payload schemas (governed by separate event/RPC standards when introduced).

## 3. Rules

- **R1 (`MUST`):** Design APIs **contract-first** using OpenAPI 3.1 (or 3.0.x where tooling requires) stored in version control as the authoritative interface specification.
- **R2 (`MUST`):** Use lowercase, plural, kebab-case nouns for resource URIs (e.g., `/api/v1/customer-orders/{orderId}`). Avoid RPC-style verbs in resource paths unless modeling a clear non-CRUD action sub-resource (e.g., `POST /api/v1/orders/{orderId}/cancel`).
- **R3 (`MUST`):** Follow HTTP method semantics and accurate status codes:
  - `GET` (safe, idempotent) -> `200 OK`
  - `POST` (create/action) -> `201 Created` (with `Location` header) or `202 Accepted` (async)
  - `PUT` (full idempotent replace) / `PATCH` (partial update) -> `200 OK` or `204 No Content`
  - `DELETE` (idempotent removal) -> `204 No Content` or `200 OK`
  - Client errors -> `400`, `401`, `403`, `404`, `409`, `422`, `429`; Server errors -> `500`, `502`, `503`, `504`.
- **R4 (`MUST`):** Paginate every unbounded collection endpoint with explicit page size bounds (default + maximum cap, e.g., default `20`, max `100`) and return consistent pagination metadata (or cursor tokens for large/high-churn datasets).
- **R5 (`MUST`):** Support an `Idempotency-Key` header on non-idempotent write endpoints whose duplication causes financial, inventory, or external side effects.
- **R6 (`MUST`):** Version public APIs explicitly by major version (`/api/v1/...`). Minor/additive changes MUST remain backward-compatible without bumping the major version.
- **R7 (`SHOULD`):** Use `camelCase` JSON property names consistently across request/response payloads and ISO-8601 UTC strings for timestamps (`2026-12-22T04:15:30Z`).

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

### Bad

```http
POST /api/getOrderList?pageSize=999999   -- RPC verb, POST for read, unbounded page size (violates R2, R3, R4)
```

## 5. Verification & Enforcement

- **Automated / CI:** OpenAPI linting (e.g., Spectral) and breaking-change diff checks (`oasdiff`) on PRs modifying OpenAPI specs.
- **Code Review / AI Check:** Verify OpenAPI spec matches implementation, status codes are accurate, collections enforce max page size, and critical writes support idempotency.

## 6. References

- Related Standards: `STD-API-002`, `STD-SEC-002`, `STD-ARCH-001`
- External: [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110)
