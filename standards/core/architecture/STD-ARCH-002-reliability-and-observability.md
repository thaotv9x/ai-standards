---
id: STD-ARCH-002
title: Reliability, Resilience, and Observability
domain: architecture
layer: core
stacks:
  - all
status: active
version: 1.0.0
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

Distributed and interactive systems inevitably encounter network latency, downstream outages, and unexpected traffic spikes. Built-in resilience and structured observability prevent cascading failures and drastically reduce Mean Time to Recovery (MTTR).

## 2. Scope

- **Applies to:** Backend services, background workers, API gateways, and client-to-server network boundaries.
- **Out of scope:** Offline single-process tools with no external I/O (only structured logging rules apply).

## 3. Rules

- **R1 (`MUST`):** Every outbound network, database, or external I/O call MUST configure explicit connection and read/execution timeouts. Unbounded waits are prohibited.
- **R2 (`MUST`):** Emit structured logs (e.g., JSON in production) containing timestamp (UTC ISO-8601), severity level, service/component name, correlation/trace ID, and concise event message.
- **R3 (`MUST`):** Propagate a correlation/trace identifier across synchronous and asynchronous service boundaries (e.g., W3C `traceparent` or standard correlation header).
- **R4 (`MUST`):** Retry ONLY transient failures on idempotent operations using bounded attempts with exponential backoff and jitter. Non-idempotent mutations MUST NOT be blindly retried without an idempotency mechanism.
- **R5 (`MUST`):** Expose health endpoints distinguishing liveness (process alive) from readiness (dependencies ready to serve traffic) for all deployed services.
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

### Bad

```text
System.out.println("Payment failed again!"); // Unstructured, no trace_id, no context (violates R2, R3)
httpClient.get(url); // Infinite timeout, unbounded retry loop (violates R1, R4)
```

## 5. Verification & Enforcement

- **Automated / CI:** Static rules flagging default/missing HTTP client timeouts or raw console logging (`System.out`, `console.log` in production code).
- **Code Review / AI Check:** Verify every new external call defines timeout, retry policy (with idempotency check), and structured error telemetry without PII/secrets.

## 6. References

- Related Standards: `STD-CODE-002`, `STD-SEC-001`, `STD-API-001`
- External: [W3C Trace Context](https://www.w3.org/TR/trace-context/)
