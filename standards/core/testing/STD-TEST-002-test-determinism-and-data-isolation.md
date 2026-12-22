---
id: STD-TEST-002
title: Test Determinism, Speed, and Data Isolation
domain: testing
layer: core
stacks:
  - all
status: active
version: 1.0.0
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

Flaky, slow, or order-dependent tests erode developer trust in CI, block releases, and mislead AI agents attempting automated verification. Deterministic, isolated, and fast tests keep feedback loops reliable.

## 2. Scope

- **Applies to:** All automated unit, integration, contract, and E2E tests running locally or in CI.
- **Out of scope:** Dedicated staging soak tests running against shared external sandboxes.

## 3. Rules

- **R1 (`MUST`):** Every automated test MUST be deterministic and independent of execution order—running a single test in isolation or the suite in randomized order MUST produce identical results.
- **R2 (`MUST NOT`):** Depend on real wall-clock time (`now()`), system locale/timezone, or unseeded randomness in unit tests; inject controllable clocks/seeds instead.
- **R3 (`MUST NOT`):** Use arbitrary fixed sleeps (`Thread.sleep`, `setTimeout`, `WaitForSeconds`) to wait for asynchronous conditions; use explicit synchronization primitives, fake timers, or bounded polling assertions.
- **R4 (`MUST`):** Isolate test state and data per test (fresh fixtures, ephemeral containers/databases, or transaction rollback). Tests MUST NOT share mutable global state or depend on pre-seeded shared staging databases.
- **R5 (`MUST NOT`):** Copy real production PII or sensitive customer records into test fixtures; generate synthetic, representative test data via factories or builders.
- **R6 (`MUST NOT`):** Call live third-party internet services during unit or CI integration tests; stub or emulate external boundaries (e.g., WireMock, MSW, Testcontainers).
- **R7 (`SHOULD`):** Keep unit test suites fast (target milliseconds per test, full unit suite under ~2 minutes) so engineers and AI tools run them on every iteration.

## 4. Examples

### Good

```text
clock = FixedClock("2026-12-22T00:00:00Z")
service = SubscriptionService(clock)
assert service.isExpired(expiry="2026-12-21T23:59:59Z") == true
```

### Bad

```text
// Relies on real current date and hardcoded 2-second sleep (violates R2, R3)
service.scheduleRenewal()
sleep(2000)
assert service.status == "RENEWED"
```

## 5. Verification & Enforcement

- **Automated / CI:** Run CI test suites in clean, isolated runners without outbound third-party network dependencies; quarantine and immediately ticket any test exhibiting flake.
- **Code Review / AI Check:** Flag `sleep` calls, unmocked external HTTP calls, `Date.now()`/`Instant.now()` inside assertions, shared mutable static fixtures, and realistic PII literals.

## 6. References

- Related Standards: `STD-TEST-001`, `STD-SEC-001`, `STD-DB-002`
