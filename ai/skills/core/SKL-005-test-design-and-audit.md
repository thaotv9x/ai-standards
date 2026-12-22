---
id: SKL-005
name: test-design-and-audit
description: Designs behavior-focused test cases across the test pyramid and audits existing test suites for determinism, isolation, speed, and coverage gaps.
layer: core
stacks:
  - all
status: active
version: 1.0.0
standards_referenced:
  - STD-TEST-001
  - STD-TEST-002
  - STD-SEC-002
inputs:
  - Feature specification, bug RCA, or source/test files
  - Target technology stack / testing framework
outputs:
  - Structured test case matrix (unit, integration, contract, negative/security) or test quality audit report
triggers:
  - design tests
  - audit test suite
  - write regression test plan
owner: qa-engineering-guild
---

# SKL-005: Test Design & Test Suite Audit

## 1. Objective

Ensure features and bugfixes are verified by fast, deterministic, isolated, behavior-focused tests that satisfy `STD-TEST-001` and `STD-TEST-002`.

## 2. Procedure

1. **Map the Test Pyramid (`STD-TEST-001 R1`):** Classify test cases into Unit (domain logic & edge cases), Integration (real DB/HTTP/Auth boundaries), Contract (API/schema compatibility), and focused E2E (critical user journeys).
2. **Enforce Behavioral & Negative Coverage (`STD-TEST-001 R2–R4`):** Include happy paths, boundary values, invalid inputs, unauthorized/forbidden access (`401`/`403`/IDOR), downstream timeouts, and an explicit failing-first regression test for bugfixes.
3. **Audit Determinism & Isolation (`STD-TEST-002 R1–R6`):** Flag and eliminate:
   - Order-dependent tests or shared mutable state.
   - Real wall-clock (`now()`), timezone, or unseeded random dependencies (replace with injected clock/seed).
   - Fixed sleeps (`Thread.sleep`, `setTimeout`) instead of explicit synchronization or fake timers.
   - Live external internet calls (replace with stubs/Testcontainers/`HttpTestingController`).
   - Real production PII in fixtures (replace with synthetic builders/factories).
4. **Check Test Hygiene (`STD-TEST-001 R5, R6`):** Flag unexplained skipped/disabled tests (`@Disabled`, `xit`), tautological assertions, and over-mocking of domain logic under test.

## 3. Output Format

- **Design mode:** Test Matrix table (`Layer | Test Name (AAA) | Scenario | Expected Outcome | Standard`) plus fixture/isolation notes.
- **Audit mode:** Findings list tagged `[blocking]` / `[suggestion]` citing `STD-TEST-001` / `STD-TEST-002` with concrete refactoring steps.
