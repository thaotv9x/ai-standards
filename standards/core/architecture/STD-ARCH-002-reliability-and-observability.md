---
id: STD-ARCH-002
title: Reliability, Resilience, and Observability
domain: architecture
layer: core
stacks:
  - all
status: active
version: 1.1.0
severity: must
extends: []
applies_to:
  - architecture
  - observability
  - resilience
  - logging
owner: architecture-guild
last_reviewed: 2026-12-22
---

# STD-ARCH-002: Reliability, Resilience, and Observability

## 1. Purpose & Context

Distributed and interactive systems inevitably encounter network latency, downstream outages, and traffic spikes. Explicit timeout budgets, safe health probes, bounded retries, and structured observability prevent cascading failures and drastically reduce Mean Time to Recovery (MTTR).

## 2. Scope

- **Applies to:** Backend services, background workers, API gateways, and client-to-server network boundaries.
- **Out of scope:** Offline single-process tools with no external I/O (only structured logging rules apply).

## 3. Rules

- **R1 (`MUST`):** Configure explicit **timeout budgets** (connect, read/execution, and overall request deadline) on every outbound network, database, or external I/O call. Downstream timeout budgets MUST fit strictly within the caller's SLA deadline; unbounded waits are prohibited.
- **R2 (`MUST`):** Emit structured logs (e.g., JSON in production) containing UTC ISO-8601 timestamp, severity level, service/component name, correlation/trace ID, and concise event identifier—never leaking secrets or unredacted PII ([STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md) R4, [STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) R4).
- **R3 (`MUST`):** Propagate a correlation/trace identifier across synchronous and asynchronous service boundaries (e.g., W3C `traceparent` or standardized correlation header).
- **R4 (`MUST`):** Retry ONLY transient failures on idempotent operations using bounded attempts with exponential backoff and jitter (within the overall timeout budget from R1). Non-idempotent mutations MUST NOT be retried without an idempotency mechanism ([STD-API-001](../api/STD-API-001-rest-design-and-versioning.md) R5).
- **R5 (`MUST`):** Expose dedicated health endpoints with strictly separated semantics and safe payloads:
  - **Liveness (`/health/live` or equivalent):** Verifies only that the local process is alive and not deadlocked. Liveness `MUST NOT` depend on external databases, message brokers, or downstream services (prevents cascading restart storms during dependency outages).
  - **Readiness (`/health/ready` or equivalent):** `SHOULD` verify critical local and external dependencies required to serve traffic so orchestrators/load balancers drain unhealthy instances safely.
  - **Information safety (`MUST NOT`):** Health endpoints MUST NOT disclose sensitive internal details (credentials, connection strings, internal hostnames, stack traces, or dependency versions) to unauthenticated callers.
- **R6 (`SHOULD`):** Implement circuit breakers, bulkheads, or graceful degradation for non-critical downstream dependencies so partial failures do not take down core user journeys.
- **R7 (`SHOULD`):** Instrument golden signals (latency, traffic, error rate, saturation) for every critical workflow and external integration.

## 4. Examples

### Good

```json
{
  "timestamp": "2026-12-22T04:15:30.120Z",
  "level": "WARN",
  "service": "order-service",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "event": "payment_gateway_timeout",
  "attempt": 2,
  "timeout_ms": 3000
}
```

```text
GET /health/live   -> 200 OK  { "status": "UP" }               # Process check only, zero DB/downstream calls
GET /health/ready  -> 503     { "status": "DEGRADED" }         # Safe summary, no internal hostnames or errors
```

### Bad

```text
// Violates R2 & R3: unstructured raw stdout logging without trace_id or context
print_raw_stdout("Payment failed again!")

// Violates R1 & R4: unbounded default timeout and blind retry on non-idempotent charge
httpClient.post(url, payload, timeout=INFINITE, retries=UNBOUNDED)
```

## 5. Verification & Enforcement

- **Automated / CI:** Static rules flagging missing outbound client timeouts and unstructured raw stdout/stderr logging in production source; integration tests asserting liveness stays `200` when downstream dependencies are unavailable and readiness reflects dependency health safely.
- **Code Review / AI Check:** Verify every external call defines timeout budgets and safe idempotent retry limits, trace IDs propagate across boundaries, and health probes disclose no sensitive internals.
- **Acceptance Criteria:**
  - **PASS:** Every outbound I/O client configures explicit connect/read timeouts within a documented budget (R1); production logs are structured with trace IDs and zero secrets/PII (R2, R3); retries are bounded and idempotent (R4); liveness is isolated from external dependencies, readiness tracks required dependencies, and health payloads expose no sensitive internals (R5).
  - **FAIL:** Any unbounded I/O timeout, blind retry on non-idempotent mutation, liveness probe querying an external DB, health endpoint leaking credentials/stack traces, or unstructured production logging.

## 6. References

- Related Standards: [STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md), [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md), [STD-API-001](../api/STD-API-001-rest-design-and-versioning.md)
- External: [W3C Trace Context](https://www.w3.org/TR/trace-context/)
