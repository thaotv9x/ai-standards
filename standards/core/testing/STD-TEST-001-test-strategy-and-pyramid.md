---
id: STD-TEST-001
title: Test Strategy, Pyramid, and Quality Gates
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
  - qa
  - quality-gates
owner: qa-engineering-guild
last_reviewed: 2026-12-22
---

# STD-TEST-001: Test Strategy, Pyramid, and Quality Gates

## 1. Purpose & Context

Automated testing gives engineering teams and AI assistants fast, objective confidence to refactor and ship frequently. A balanced test strategy verifies observable behavior and critical system boundaries rather than chasing brittle, low-value coverage metrics.

## 2. Scope

- **Applies to:** All production services, web applications, database migration repositories, shared libraries, and client applications.
- **Out of scope:** Exploratory manual QA sessions and scheduled load/chaos testing campaigns (governed per release plan).

## 3. Rules

- **R1 (`MUST`):** Follow a balanced **Test Pyramid**:
  - **Unit Tests (base, fastest, majority):** Verify pure domain logic, business rules, edge cases, and state transitions in isolation.
  - **Integration / Component Tests (middle):** Verify real boundaries—database queries and migrations, API handlers and serialization, authorization filters, and UI component interactions.
  - **Contract / E2E Tests (top, focused):** Verify API/schema contract compatibility and critical end-to-end user journeys without duplicating unit-level edge cases.
- **R2 (`MUST`):** Include automated tests with every behavioral feature PR and a dedicated **regression test** reproducing the defect for every bugfix PR.
- **R3 (`MUST`):** Assert observable behavior and public contracts rather than private internal implementation details so safe refactoring does not needlessly break tests.
- **R4 (`MUST`):** Cover both happy paths and negative/boundary scenarios (invalid inputs, unauthorized/forbidden access, not-found, conflict, timeout/error handling).
- **R5 (`MUST NOT`):** Merge PRs with skipped or disabled failing tests (e.g., disabled/ignored test annotations) without a linked tracking issue and explicit reviewer approval.
- **R6 (`SHOULD`):** Structure tests cleanly using **Arrange-Act-Assert (AAA)** with descriptive names expressing `<unit/behavior>_<scenario>_<expectedOutcome>`.
- **R7 (`SHOULD`):** Enforce meaningful coverage gates on new/changed code (e.g., >= 80% line/branch coverage on domain and application logic) while treating coverage as a floor, never sole proof of correctness.

## 4. Examples

### Good

```text
test_createOrder_whenInventoryInsufficient_returnsDomainConflictError():
  // Arrange: inventory = 1, requested = 3
  // Act: invoke orderService.createOrder(...)
  // Assert: fails with ORDER_INSUFFICIENT_STOCK and zero persisted order records
```

### Bad

```text
test_orderService():
  // Violates R3 & R4: mocks core domain logic under test and asserts only result != null
```

## 5. Verification & Enforcement

- **Automated / CI:** Mandatory unit, integration, and contract test suites in PR CI pipelines; diff-coverage reporting and skipped-test detection.
- **Code Review / AI Check:** Verify new features include behavior tests, bugfixes include reproducing regression tests, security/auth negative paths are covered, and no unexplained skipped tests exist.
- **Acceptance Criteria:**
  - **PASS:** Every behavioral PR adds/updates automated tests across appropriate pyramid tiers (R1, R2); bugfixes include a regression test (R2); assertions test public contracts across positive and negative paths (R3, R4); zero unexplained disabled/skipped tests (R5).
  - **FAIL:** Behavioral PR or bugfix merged without automated verification, tests asserting only trivial non-null results or private internals, or newly skipped failing tests without tracking issue and approval.

## 6. References

- Related Standards: [STD-TEST-002](STD-TEST-002-test-determinism-and-data-isolation.md), [STD-SE-002](../software-engineering/STD-SE-002-code-review-and-pull-requests.md), [STD-API-002](../api/STD-API-002-api-error-contract-and-compatibility.md)
- Templates: [templates/test-plan-template.md](../../../templates/test-plan-template.md)
