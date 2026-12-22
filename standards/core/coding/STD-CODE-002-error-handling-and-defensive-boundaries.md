---
id: STD-CODE-002
title: Error Handling and Defensive Boundaries
domain: coding
layer: core
stacks:
  - all
status: active
version: 1.0.0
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

Silent failures, overly broad exception catches, and leaky stack traces hide root causes in production and expose security vulnerabilities. Consistent error handling makes failure paths explicit, diagnosable, and safe.

## 2. Scope

- **Applies to:** All application code, domain libraries, API handlers, background jobs, and client logic.
- **Out of scope:** API wire-format error envelopes (covered specifically in `STD-API-002`).

## 3. Rules

- **R1 (`MUST`):** Validate inputs and preconditions at system boundaries (API handlers, message consumers, UI form boundaries, public library entry points) and fail fast with clear, actionable errors.
- **R2 (`MUST NOT`):** Swallow errors silently (e.g., empty `catch` blocks or ignored error return values). Every caught error MUST be either handled meaningfully, translated with preserved root cause, or logged and re-thrown.
- **R3 (`MUST`):** Distinguish expected domain/business errors (e.g., `InsufficientBalance`, `ResourceNotFound`) from unexpected technical/infrastructure failures (e.g., DB connection loss) using explicit error types or result wrappers.
- **R4 (`MUST NOT`):** Expose raw stack traces, internal SQL/driver messages, file paths, or sensitive data in user-facing error responses or logs.
- **R5 (`MUST`):** Release external resources (file handles, DB connections, network streams, locks) deterministically via language-native scoped cleanup (`try-with-resources`, `using`, `finally`, RAII).
- **R6 (`SHOULD`):** Avoid catching generic top-level exceptions (`Exception`, `Throwable`, `catch (...)`) inside inner business logic; reserve catch-all boundaries for top-level middleware/dispatchers.
- **R7 (`SHOULD`):** Log each failure once at the appropriate handling boundary with full structured context rather than logging and re-throwing at every layer (log-and-throw anti-pattern).

## 4. Examples

### Good

```text
try:
  return paymentClient.charge(orderId, amount)
catch TimeoutError as err:
  throw PaymentGatewayUnavailableError("Gateway timed out", cause=err)
```

### Bad

```text
try:
  paymentClient.charge(orderId, amount)
catch Exception:
  return null // Swallows error, loses root cause, returns ambiguous null (violates R2, R6)
```

## 5. Verification & Enforcement

- **Automated / CI:** Static analysis rules for empty catch blocks, unclosed resources, and generic exception catches.
- **Code Review / AI Check:** Inspect error propagation paths for preserved causes, absence of silent catches, proper resource cleanup, and redaction of sensitive details.

## 6. References

- Related Standards: `STD-ARCH-002`, `STD-API-002`, `STD-SEC-002`
