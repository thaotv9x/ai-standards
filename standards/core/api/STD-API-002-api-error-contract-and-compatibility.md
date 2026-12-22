---
id: STD-API-002
title: API Error Contract and Backward Compatibility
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
  - error-handling
  - backward-compatibility
owner: architecture-guild
last_reviewed: 2026-12-22
---

# STD-API-002: API Error Contract and Backward Compatibility

## 1. Purpose & Context

Inconsistent error payloads force every client (Angular, Unity, partner integrations) to write brittle custom parsers, while unannounced breaking changes cause cascading client failures. A standardized error contract and strict compatibility rules keep integrations resilient.

## 2. Scope

- **Applies to:** All HTTP/REST API error responses and contract evolution lifecycle.
- **Out of scope:** Internal exception class hierarchies inside a single service (`STD-CODE-002`).

## 3. Rules

- **R1 (`MUST`):** Return all 4xx/5xx API errors using **RFC 9457 Problem Details** (`application/problem+json`) extended with a stable machine-readable `code`, `traceId`, and optional field-level `errors` array for validation failures.
- **R2 (`MUST`):** Keep `code` values stable, documented in OpenAPI, and domain-namespaced (e.g., `ORDER_INSUFFICIENT_STOCK`, `VALIDATION_FAILED`) so clients never parse human-readable `detail` strings for control flow.
- **R3 (`MUST NOT`):** Return `200 OK` with an error body (e.g., `{"success": false, "error": "..."}`) for failed HTTP API calls.
- **R4 (`MUST NOT`):** Leak internal stack traces, SQL errors, hostnames, or sensitive data in `detail` or extension fields of API error responses.
- **R5 (`MUST`):** Maintain backward compatibility within a major API version:
  - **Allowed (non-breaking):** Adding optional request fields, adding new response fields, adding new endpoints.
  - **Prohibited without major version bump:** Removing/renaming fields, changing field data types, making optional inputs required, changing semantic meaning of existing status/error codes.
- **R6 (`MUST`):** Deprecate endpoints or versions using standard `Deprecation` and `Sunset` HTTP response headers alongside OpenAPI `deprecated: true` and consumer communication prior to removal.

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

### Bad

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "ok": false,
  "message": "NullPointerException at OrderService.java:84"
}
```
*(Violates R1, R3, R4: masks failure as 200 OK and exposes internal stack details.)*

## 5. Verification & Enforcement

- **Automated / CI:** Contract tests validating error schemas against `application/problem+json`; OpenAPI breaking-change CI gate (`oasdiff`).
- **Code Review / AI Check:** Inspect global exception handlers and API controllers for RFC 9457 compliance, stable error codes, and backward-compatible payload evolution.

## 6. References

- Related Standards: `STD-API-001`, `STD-CODE-002`, `STD-ARCH-002`
- External: [RFC 9457 — Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457)
