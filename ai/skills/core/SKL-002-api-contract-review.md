---
id: SKL-002
name: api-contract-review
description: Audits OpenAPI specifications and HTTP endpoint implementations for REST semantics, RFC 9457 errors, pagination, idempotency, and backward compatibility.
layer: core
stacks:
  - all
status: active
version: 1.0.0
standards_referenced:
  - STD-API-001
  - STD-API-002
  - STD-SEC-002
  - STD-ARCH-001
inputs:
  - OpenAPI specification (current and previous version if comparing)
  - HTTP controller/router handlers and request/response DTO definitions
outputs:
  - API contract compliance report with Standard ID citations
  - Backward-compatibility and breaking-change risk assessment
triggers:
  - review API contract
  - check OpenAPI spec
  - check breaking API changes
owner: architecture-guild
---

# SKL-002: API Contract & Compatibility Review

## 1. Objective

Ensure HTTP/REST API definitions and implementations conform to `STD-API-001`, `STD-API-002`, and `STD-SEC-002` before contract changes are published to consumers.

## 2. Procedure

1. **Contract-First Parity (`STD-API-001 R1`):** Verify every new/changed endpoint is accurately documented in OpenAPI (paths, params, schemas, status codes, error responses).
2. **Resource & HTTP Semantics (`STD-API-001 R2, R3`):** Check plural kebab-case resource URIs, proper HTTP verbs (`GET`/`POST`/`PUT`/`PATCH`/`DELETE`), accurate status codes (`201` + `Location`, `204`, `400`/`401`/`403`/`404`/`409`/`422`), and `camelCase` JSON + ISO-8601 UTC timestamps (`R7`).
3. **Pagination & Idempotency (`STD-API-001 R4, R5`):** Confirm every list endpoint enforces a default and maximum page size; confirm critical state-mutating `POST` endpoints accept `Idempotency-Key`.
4. **Error Envelope (`STD-API-002 R1–R4`):** Verify 4xx/5xx responses use RFC 9457 `application/problem+json` with stable machine-readable `code` and `traceId`, never masking errors behind `200 OK` or leaking stack traces.
5. **Backward Compatibility (`STD-API-002 R5, R6`):** Compare against prior contract—flag removed/renamed fields, type changes, new required inputs, or semantic shifts within the same major version as `[blocking]`. Verify `Deprecation` and `Sunset` headers for deprecated endpoints.
6. **AuthN/AuthZ & Boundary Validation (`STD-SEC-002 R1, R2`):** Confirm security schemes, role/ownership requirements, and input schema bounds (`minLength`, `maxLength`, `minimum`, `maximum`, patterns).

## 3. Output Format

Return a concise table of findings (`Severity | Endpoint/Schema | Rule Violated | Issue | Recommended Fix`) followed by a **Compatibility Verdict** (`Backward-Compatible` or `Breaking — Major Version Required`).
