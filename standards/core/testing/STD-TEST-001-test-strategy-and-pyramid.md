---
id: STD-TEST-001
title: Test Strategy, Pyramid, and Quality Gates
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
  - qa
  - quality-gates
owner: qa-engineering-guild
last_reviewed: 2026-12-22
---

# STD-TEST-001: Test Strategy, Pyramid, and Quality Gates

## 1. Purpose & Context

Automated testing gives teams and AI assistants fast, objective confidence to refactor and ship frequently. A balanced test strategy focuses effort on verifying real behavior and critical boundaries rather than chasing brittle, low-value coverage metrics.

## 2. Scope

- **Applies to:** All production services, web applications, database migration repositories, shared libraries, and game/client projects.
- **Out of scope:** Exploratory manual QA sessions and load/chaos testing schedules (defined per release plan).

## 3. Rules

- **R1 (`MUST`):** Follow a balanced **Test Pyramid**:
  - **Unit Tests (base, fastest, majority):** Verify pure domain logic, business rules, edge cases, and state transitions in isolation.
  - **Integration / Component Tests (middle):** Verify real boundaries—database queries/migrations, HTTP controllers/serialization, auth filters, and UI component interactions.
  - **Contract / E2E Tests (top, focused):** Verify critical end-to-end user journeys and API contract compatibility without duplicating unit-level edge cases.
- **R2 (`MUST`):** Include automated tests with every behavioral feature PR and a dedicated **regression test** that reproduces the defect for every bugfix PR.
- **R3 (`MUST`):** Test observable behavior and contracts rather than internal private implementation details so refactoring does not unnecessarily break tests.
- **R4 (`MUST`):** Cover both happy paths and negative/boundary cases (invalid input, unauthorized access, not-found, conflict, timeout/error handling).
- **R5 (`MUST NOT`):** Merge PRs with skipped/disabled failing tests (`@Disabled`, `xit`, `[Ignore]`) without a linked tracking issue and explicit reviewer approval.
- **R6 (`SHOULD`):** Structure tests cleanly using **Arrange-Act-Assert (AAA)** with descriptive test names expressing `<unit/behavior>_<scenario>_<expectedOutcome>`.
- **R7 (`SHOULD`):** Enforce meaningful coverage gates on new/changed code (e.g., >= 80% line/branch coverage on domain and service layers) while treating coverage as a floor, not proof of correctness.

## 4. Examples

### Good

```text
test_createOrder_whenInventoryInsufficient_returnsDomainConflictError():
  // Arrange: inventory = 1, requested = 3
  // Act: call orderService.createOrder(...)
  // Assert: fails with ORDER_INSUFFICIENT_STOCK and no order persisted
```

### Bad

```text
test_orderService():
  // Calls method, asserts result != null, mocks everything including domain logic (violates R3, R4)
```

## 5. Verification & Enforcement

- **Automated / CI:** Mandatory unit + integration test suites in GitHub Actions PR workflows; coverage report diff check on PRs.
- **Code Review / AI Check:** Verify new logic has behavior-focused tests, bugfixes include regression tests, security/auth negative paths are tested, and no unexplained skipped tests exist.

## 6. References

- Related Standards: `STD-TEST-002`, `STD-SE-002`, `STD-API-002`
- Templates: `templates/test-plan-template.md`
