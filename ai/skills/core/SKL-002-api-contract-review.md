---
id: SKL-002
name: api-contract-review
description: Audits OpenAPI specs and HTTP endpoints for REST semantics, canonical pagination, full Idempotency-Key behavior, RFC 9457 errors, and RFC 9745/8594 deprecation.
layer: core
stacks:
  - all
status: active
version: 1.1.0
standards_referenced:
  - STD-API-001
  - STD-API-002
  - STD-SEC-002
  - STD-SEC-003
  - STD-ARCH-001
inputs:
  - OpenAPI specification (current and previous version when comparing)
  - HTTP controller/router handlers and request/response DTO definitions
outputs:
  - API contract compliance table with exact Standard ID citations
  - Backward-compatibility and deprecation verdict (Backward-Compatible / Breaking)
triggers:
  - review API contract
  - check OpenAPI spec
  - check breaking API changes
owner: architecture-guild
---

# SKL-002: API Contract & Compatibility Review

## 1. Objective

Ensure HTTP/REST API specifications and implementations conform to `STD-API-001`, `STD-API-002`, `STD-SEC-002`, and `STD-SEC-003` before contracts are published to consumers.

## 2. Applicability & Prerequisites

- **Primary Agents:** `AGT-002` (`solution-architect`), `AGT-008` (`code-reviewer`); secondary for `AGT-006`, `AGT-007`.

## 3. Procedure

1. **Contract-First Parity (`STD-API-001 R1`):** Verify every new/changed endpoint, parameter, schema, and error response matches the version-controlled OpenAPI 3.1/3.0 specification.
2. **Resource & HTTP Semantics (`STD-API-001 R2, R3, R7`):** Check plural `kebab-case` resource URIs, accurate HTTP methods/status codes (`201` + `Location`, `204`, `400`/`401`/`403`/`404`/`409`/`422`), `camelCase` JSON, and ISO-8601 UTC timestamps.
3. **Canonical Pagination & Full Idempotency (`STD-API-001 R4, R5`):** Verify bounded pagination (`default <= 20`, `max <= 100`) with canonical offset or cursor metadata envelope; confirm side-effecting writes enforce scoped `Idempotency-Key` with payload fingerprint, identical replay, `409`/`422` conflict on mismatched payload, concurrent in-flight protection, and documented TTL (`>= 24h`).
4. **RFC 9457 Error Envelope (`STD-API-002 R1–R4`):** Confirm 4xx/5xx responses emit `application/problem+json` with `UPPER_SNAKE_CASE` domain-namespaced `code` and `traceId`, zero `200 OK` error wrappers, and zero leaked stack traces/SQL/secrets/PII.
5. **Backward Compatibility & Deprecation (`STD-API-002 R5, R6`):** Flag removed/renamed fields, type changes, or new required inputs within the same major version as `[blocking]`. Verify deprecated endpoints emit RFC 9745 `Deprecation` + RFC 8594 `Sunset` headers and respect organizational notice windows (90d internal / 180d external).
6. **AuthZ, Input Bounds & PII Minimization (`STD-SEC-002 R1–R2`, `STD-SEC-003 R2, R8`):** Confirm security schemes, ownership checks, input schema constraints, minimized PII in responses, and zero raw PII in URLs/query strings.

## 4. Output Contract

Return a findings table (`Severity | Endpoint/Schema | Rule Violated | Issue | Recommended Fix`) and **Compatibility Verdict** (`Backward-Compatible` or `Breaking — Major Version Required`).

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** OpenAPI 3.1 spec with bounded pagination, RFC 9457 `UPPER_SNAKE_CASE` errors, and scoped `Idempotency-Key` -> `Backward-Compatible` (0 `[blocking]`).
- **Negative scenario:** Endpoint returning `200 OK` with `{"ok": false}`, unbounded `pageSize`, or raw `nationalId` in query string -> `[blocking]` citing `STD-API-002 R1/R3`, `STD-API-001 R4`, `STD-SEC-003 R8`.
