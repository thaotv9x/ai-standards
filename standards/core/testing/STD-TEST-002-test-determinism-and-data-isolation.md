---
id: STD-TEST-002
title: Test Determinism, Speed, and Data Isolation
domain: testing
layer: core
stacks:
  - all
status: active
version: 1.1.0
severity: must
extends: []
applies_to:
  - testing
  - reliability
  - test-data
owner: qa-engineering-guild
last_reviewed: 2026-12-22
---

# STD-TEST-002: Test Determinism, Speed, and Data Isolation

## 1. Purpose & Context

Flaky, slow, or order-dependent tests erode developer trust in CI, stall releases, and mislead AI assistants during automated verification. Deterministic, isolated, and fast tests keep feedback loops reliable.

## 2. Scope

- **Applies to:** All automated unit, integration, contract, and E2E tests executing locally or in CI pipelines.
- **Out of scope:** Dedicated staging soak tests running intentionally against isolated sandbox environments.

## 3. Rules

- **R1 (`MUST`):** Every automated test MUST be deterministic and independent of execution order—running a single test in isolation or running the suite in randomized order MUST produce identical pass/fail outcomes.
- **R2 (`MUST NOT`):** Depend on real wall-clock time, host locale/timezone, or unseeded randomness in unit tests; inject controllable clocks, fixed timezones (UTC), and deterministic seeds instead.
- **R3 (`MUST NOT`):** Use arbitrary fixed wall-clock sleeps to wait for asynchronous conditions; use explicit synchronization primitives, virtual/fake timers, or bounded condition-polling assertions.
- **R4 (`MUST`):** Isolate test state and data per test (fresh fixtures, ephemeral test containers/databases, or clean transaction rollbacks). Tests MUST NOT share mutable global state or depend on pre-seeded shared staging databases.
- **R5 (`MUST NOT`):** Copy real production PII or sensitive customer records into test fixtures ([STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md) R4); generate synthetic, representative data via factories or builders.
- **R6 (`MUST NOT`):** Call live external third-party internet services during unit or CI integration tests; emulate or stub external network boundaries using controlled local test doubles or ephemeral containers.
- **R7 (`SHOULD`):** Keep unit test suites fast (target milliseconds per test, full unit suite under 2 minutes) so engineers and AI tools execute them on every iteration.

## 4. Examples

### Good

```text
clock = FixedClock("2026-12-22T00:00:00Z")
service = SubscriptionService(clock)
assert service.isExpired(expiry="2026-12-21T23:59:59Z") == true
```

### Bad

```text
// Violates R2 & R3: relies on real system clock and arbitrary 2-second fixed sleep
service.scheduleRenewal()
sleep_ms(2000)
assert service.status == "RENEWED"
```

## 5. Verification & Enforcement

- **Automated / CI:** Execute CI test suites in clean, isolated runners without outbound third-party network dependencies; quarantine and immediately ticket any test exhibiting nondeterministic failure.
- **Code Review / AI Check:** Flag arbitrary sleep calls, unmocked live external HTTP calls, ambient current-time reads inside test assertions, shared mutable fixtures, and realistic production PII literals.
- **Acceptance Criteria:**
  - **PASS:** Tests pass identically in isolation and randomized order (R1); clocks/seeds are controlled (R2); zero fixed wall-clock sleeps in async tests (R3); state/data is isolated per test (R4); zero real PII in fixtures (R5); zero live third-party network calls (R6).
  - **FAIL:** Any flaky/order-dependent test, fixed `sleep` synchronization, shared mutable global fixture, live internet dependency in unit/CI tests, or production PII copied into test data.

## 6. References

- Related Standards: [STD-TEST-001](STD-TEST-001-test-strategy-and-pyramid.md), [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-003](../security/STD-SEC-003-data-privacy-pii-and-audit-logging.md), [STD-DB-002](../database/STD-DB-002-migrations-and-transactions.md)
