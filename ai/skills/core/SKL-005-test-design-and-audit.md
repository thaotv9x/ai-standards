---
id: SKL-005
name: test-design-and-audit
description: Designs behavior-focused tests across the test pyramid and audits suites for determinism, isolation, security/privacy assertions, and reproducible CI execution.
layer: core
stacks:
  - all
status: active
version: 1.1.0
standards_referenced:
  - STD-TEST-001
  - STD-TEST-002
  - STD-SEC-002
  - STD-SEC-003
  - STD-SE-003
inputs:
  - Feature specification, bug RCA, or source/test files
  - Target technology stack / testing framework
outputs:
  - Structured test case matrix (unit, integration, contract, security/privacy) or test quality audit report
triggers:
  - design tests
  - audit test suite
  - write regression test plan
owner: qa-engineering-guild
---

# SKL-005: Test Design & Test Suite Audit

## 1. Objective

Ensure features and bugfixes are verified by fast, deterministic, isolated, behavior-focused tests satisfying `STD-TEST-001`, `STD-TEST-002`, `STD-SEC-002`, `STD-SEC-003`, and `STD-SE-003`.

## 2. Applicability & Prerequisites

- **Primary Agents:** `AGT-007` (`qa-tester`); secondary for `AGT-003`, `AGT-004`, `AGT-008`.

## 3. Procedure

1. **Map the Test Pyramid (`STD-TEST-001 R1`):** Partition cases across Unit (domain rules & edge cases), Integration (real DB/HTTP/Auth boundaries), Contract (OpenAPI/RFC 9457 compatibility), and focused E2E journeys.
2. **Behavioral, Security & Privacy Coverage (`STD-TEST-001 R2–R4`, `STD-SEC-002`, `STD-SEC-003`):** Require happy paths, invalid input bounds, `401`/`403`/IDOR negative checks, PII log-redaction checks, audit-event assertions for sensitive operations, and a failing-first regression test for every bugfix.
3. **Determinism & Data Isolation (`STD-TEST-002 R1–R6`):** Flag and eliminate order dependence, ambient wall-clock/locale reads (inject fixed clocks/seeds), fixed wall-clock sleeps, shared global fixtures, live third-party internet calls, and any real production PII in fixtures.
4. **Hygiene & CI Reproducibility (`STD-TEST-001 R5–R7`, `STD-SE-003 R5`):** Flag unexplained skipped/disabled tests, over-mocking of domain logic, and non-deterministic CI runner dependencies.

## 4. Output Contract

- **Design mode:** Test Matrix (`Layer | Test Name (AAA) | Scenario | Expected Outcome | Standard`) + synthetic fixture plan.
- **Audit mode:** `[blocking]` / `[suggestion]` findings citing `STD-TEST-001..002` / `STD-SEC-002..003` + concrete refactoring steps.

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** Deterministic AAA suite with fixed clock, Testcontainers DB, `403` IDOR negative test, and synthetic PII factory -> `PASS`.
- **Negative scenario:** Test using 2-second fixed sleep, real customer email fixture, and skipped failing test -> `[blocking]` citing `STD-TEST-002 R3/R5` and `STD-TEST-001 R5`.
