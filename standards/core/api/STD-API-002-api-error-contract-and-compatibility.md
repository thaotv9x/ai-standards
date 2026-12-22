---
id: STD-API-002
title: API Error Contract and Backward Compatibility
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
  - error-handling
  - backward-compatibility
owner: architecture-guild
last_reviewed: 2026-12-22
---

# STD-API-002: API Error Contract and Backward Compatibility

## 1. Purpose & Context

Inconsistent error payloads force every client application and partner integration to maintain brittle custom parsers, while unannounced breaking changes cause cascading consumer failures. A standardized error contract and disciplined evolution lifecycle keep APIs predictable and resilient.

## 2. Scope

- **Applies to:** All HTTP/REST API error responses, deprecation signaling, and contract evolution within a major version.
- **Out of scope:** Internal exception hierarchies and internal log handling inside a single service (covered in [STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md)).

## 3. Rules

- **R1 (`MUST`):** Return all 4xx/5xx API errors using **RFC 9457 Problem Details** (`application/problem+json`) extended with a stable machine-readable `code`, `traceId`, and optional field-level `errors` array for validation failures.
- **R2 (`MUST`):** Name error `code` values in `UPPER_SNAKE_CASE` prefixed with a domain namespace (`<DOMAIN>_<REASON>`, pattern `^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$`, e.g., `ORDER_INSUFFICIENT_STOCK`, `AUTH_TOKEN_EXPIRED`, `VALIDATION_FAILED`), document them in OpenAPI, and keep them stable so clients never parse human-readable `detail` strings for control flow.
- **R3 (`MUST NOT`):** Return `200 OK` with an error payload (e.g., `{"success": false, "error": "..."}`) for failed HTTP API calls.
- **R4 (`MUST NOT`):** Leak internal stack traces, SQL/driver diagnostics, hostnames, secrets, or PII in `detail` or extension fields of API error responses (aligned with [STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) R4 and [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md) R4).
- **R5 (`MUST`):** Maintain backward compatibility within a major API version:
  - **Allowed (non-breaking):** Adding optional request fields, adding new response fields, adding new endpoints, adding new documented error codes where clients handle unknown codes safely.
  - **Prohibited without a major version bump:** Removing or renaming fields, changing field types/formats, turning optional inputs into required inputs, or changing the semantic meaning of existing status/error codes.
- **R6 (`MUST`):** Signal endpoint or API version deprecation using standard HTTP **RFC 9745 (`Deprecation`)** and **RFC 8594 (`Sunset`)** response headers alongside OpenAPI `deprecated: true` and proactive consumer notice prior to removal.
  - **Organizational notice-period policy:** Note that RFC 9745 and RFC 8594 define header syntax and semantics rather than a universal notice duration. Unless an emergency security removal is authorized by Security and Architecture leads, this organization's default minimum notice window is **90 calendar days** for internal APIs and **180 calendar days** (or one major release cycle) for external/partner APIs.

## 4. Examples

### Good

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/validation-failed",
  "title": "Request validation failed",
  "status": 422,
  "code": "VALIDATION_FAILED",
  "detail": "One or more request fields are invalid.",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "errors": [
    { "field": "items[0].quantity", "reason": "must be greater than 0" }
  ]
}
```

```http
HTTP/1.1 200 OK
Deprecation: @1766361600
Sunset: Wed, 24 Jun 2026 00:00:00 GMT
Link: <https://api.example.com/docs/v2-migration>; rel="deprecation"
```

### Bad

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "ok": false,
  "message": "Unhandled null dereference in order-service line 84; SELECT * FROM customer_orders failed"
}
```
*(Violates R1, R3, R4: masks failure as 200 OK, omits RFC 9457 schema & `code`, and leaks internal implementation/SQL details.)*

## 5. Verification & Enforcement

- **Automated / CI:** Contract tests validating 4xx/5xx payloads against `application/problem+json` schema and `UPPER_SNAKE_CASE` `code` pattern; OpenAPI breaking-change CI gate (e.g., `oasdiff`) blocking unversioned breaking diffs.
- **Code Review / AI Check:** Inspect global error handlers, OpenAPI error schemas, backward-compatibility diffs, and RFC 9745/8594 deprecation headers.
- **Acceptance Criteria:**
  - **PASS:** All 4xx/5xx responses emit RFC 9457 `application/problem+json` with `UPPER_SNAKE_CASE` `code` and `traceId` (R1, R2); zero `200 OK` error wrappers (R3); zero leaked internal details (R4); zero breaking changes within the same major version (R5); deprecated endpoints emit `Deprecation` + `Sunset` headers and respect organizational notice windows (R6).
  - **FAIL:** Non-RFC-9457 error format, `200 OK` failure envelope, leaked stack/SQL text, unversioned breaking OpenAPI change, or undocumented deprecation removal.

## 6. References

- Related Standards: [STD-API-001](STD-API-001-rest-design-and-versioning.md), [STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md), [STD-ARCH-002](../architecture/STD-ARCH-002-reliability-and-observability.md), [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md)
- External: [RFC 9457 — Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457), [RFC 9745 — The Deprecation HTTP Response Header Field](https://www.rfc-editor.org/rfc/rfc9745), [RFC 8594 — The Sunset HTTP Response Header Field](https://www.rfc-editor.org/rfc/rfc8594)
