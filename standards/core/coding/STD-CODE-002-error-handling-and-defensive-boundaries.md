---
id: STD-CODE-002
title: Error Handling and Defensive Boundaries
domain: coding
layer: core
stacks:
  - all
status: active
version: 1.1.0
severity: must
extends: []
applies_to:
  - coding
  - error-handling
  - reliability
owner: standards-maintainers
last_reviewed: 2026-12-22
---

# STD-CODE-002: Error Handling and Defensive Boundaries

## 1. Purpose & Context

Silent failures, overly broad exception catches, and uncontrolled error disclosure hide root causes in production and expose security vulnerabilities. Explicit error boundaries keep failure paths predictable, diagnosable in internal logs, and safe for external consumers.

## 2. Scope

- **Applies to:** All application code, domain libraries, API handlers, background workers, and client logic.
- **Out of scope:** HTTP/API wire-format error envelopes (covered in [STD-API-002](../api/STD-API-002-api-error-contract-and-compatibility.md)) and secrets/PII classification policies (covered in [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md)).

## 3. Rules

- **R1 (`MUST`):** Validate inputs and preconditions at system boundaries (API handlers, message consumers, user input boundaries, public module entry points) and fail fast with clear, actionable domain or validation errors.
- **R2 (`MUST NOT`):** Swallow errors silently (e.g., empty error handlers or ignored error return values). Every caught error MUST be handled meaningfully, translated while preserving the underlying cause, or logged and re-propagated.
- **R3 (`MUST`):** Distinguish expected domain/business errors (e.g., `InsufficientBalance`, `ResourceNotFound`) from unexpected technical/infrastructure failures (e.g., datastore timeout) using explicit error types or structured result values.
- **R4 (`MUST`):** Enforce strict separation between **user-facing error responses** and **internal structured error logs**:
  - **User-facing error responses (`MUST NOT`):** Never expose raw stack traces, internal SQL/driver diagnostics, secrets, PII, or internal infrastructure/file paths to external consumers.
  - **Internal structured error logs (`MUST` / `MAY`):** Internal root-cause details and stack traces MAY be recorded in structured error logs ([STD-ARCH-002](../architecture/STD-ARCH-002-reliability-and-observability.md)) ONLY when sensitive data (secrets, tokens, PII) is redacted per [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md) (R4) and log stores enforce least-privilege access controls and bounded retention policies.
- **R5 (`MUST`):** Release acquired external resources (file handles, database connections, network streams, locks) deterministically using language-native scoped cleanup constructs on both normal and error paths.
- **R6 (`SHOULD`):** Avoid catching broad top-level error types inside inner business logic; reserve catch-all translation boundaries for top-level middleware, request dispatchers, or worker loops.
- **R7 (`SHOULD`):** Log each failure once at the appropriate handling boundary with structured correlation context rather than logging and re-throwing repeatedly at every call layer.

## 4. Examples

### Good

```text
function processPayment(orderId, amount, traceId):
  try:
    return paymentGateway.charge(orderId, amount)
  catch GatewayTimeoutError as err:
    // Internal structured log: root cause + traceId, zero secrets/PII (R4, STD-ARCH-002)
    logger.error(event="payment_gateway_timeout", traceId=traceId, orderId=orderId, error=err)
    // External/caller boundary receives safe domain error without raw stack or infra details (R3, R4)
    throw PaymentUnavailableError(code="PAYMENT_GATEWAY_UNAVAILABLE", cause=err)
```

### Bad

```text
function processPayment(orderId, amount):
  try:
    return paymentGateway.charge(orderId, amount)
  catch AnyError as err:
    // Violates R2 & R4: returns raw internal error/stack to caller or silently returns null
    return { error: err.rawStackTrace, sql: err.internalQuery }
```

## 5. Verification & Enforcement

- **Automated / CI:** Static analysis checks flagging empty catch/error blocks, unclosed resources, and broad inner-layer exception catches.
- **Code Review / AI Check:** Inspect error propagation paths for preserved root causes, deterministic resource release, clean user-facing error translation, and redacted internal error logging.
- **Acceptance Criteria:**
  - **PASS:** Every boundary validates inputs (R1), zero silent error swallows exist (R2), domain vs. technical errors are distinct (R3), external responses contain zero stack traces/SQL/paths/secrets/PII while internal logs redact sensitive fields (R4), and resources release deterministically (R5).
  - **FAIL:** Any empty error handler, leaked stack trace/SQL detail in external responses, unredacted secret/PII in error logs, or leaked resource handle on an error path.

## 6. References

- Related Standards: [STD-ARCH-002](../architecture/STD-ARCH-002-reliability-and-observability.md), [STD-API-002](../api/STD-API-002-api-error-contract-and-compatibility.md), [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-002](../security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-SEC-003](../security/STD-SEC-003-data-privacy-pii-and-audit-logging.md)
