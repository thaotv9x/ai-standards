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
  - Feature-scoped Test Cases specification (`docs/testing/<feature>-test-cases.md` conforming to `templates/test-cases-template.md`) with 100% `AC-ID` ↔ `TC-ID` traceability and field-level validation/edge-case coverage, or test quality audit report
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

1. **Map the Test Pyramid (`STD-TEST-001 R1`):** Partition cases across Unit (domain rules & field/edge cases), Integration (real DB/HTTP/Auth boundaries), Contract (OpenAPI/RFC 9457 compatibility), and focused E2E journeys.
2. **Field-Level Validation & Edge-Case Derivation (`STD-CODE-002`, `STD-API-001`, `STD-API-002`):** For EVERY input field in the feature specification (Forms, API payloads, query/path params), systematically derive `TC-ID`s across all 7 categories using [templates/test-cases-template.md](../../../templates/test-cases-template.md):
   - **Required fields:** missing key, `null`, `""`, whitespace-only `"   "`.
   - **Optional fields** (e.g., phone, note, tax code): omitted/`null` (`PASS`), invalid format when provided (`400/422` `FAIL`), valid format (`PASS`).
   - **Date/DateTime fields:** wrong format (non-ISO-8601), invalid calendar dates (`Feb 30`, non-leap `Feb 29`), cross-field constraints (`endDate < startDate`), timezone/UTC boundaries.
   - **String fields:** length boundaries (`min - 1`, `min`, `max`, `max + 1`), Unicode/UTF-8, trimming, XSS/SQLi payloads.
   - **Numeric/Monetary fields:** negative, `0`, `> max`, non-numeric type mismatch, decimal scale/rounding.
   - **Enum & Foreign Keys:** invalid enum value, missing or soft-deleted referenced entity.
   - **State, Concurrency & Pagination:** illegal state transitions, duplicate unique keys (`409`), double-submit/`Idempotency-Key` conflicts, pagination bounds (`page=0`, `size=0`, `size > 100`, invalid `sort`).
3. **Behavioral, Live API, Browser E2E & Security Coverage (`STD-TEST-001 R2–R4`, `STD-SEC-002`, `STD-SEC-003`):** Require happy paths, real HTTP API integration tests against an ephemeral DB, `401`/`403`/IDOR negative checks, PII log-redaction checks, audit-event assertions, and a failing-first regression test for every bugfix. For any feature with a web UI, execute live Browser E2E tests (Playwright/Cypress or headless browser against the running local FE+BE) covering critical journeys and inline form-validation error states, saving screenshot evidence to `docs/testing/evidence/<feature>/<TC-ID>.png`.
4. **Determinism & Data Isolation (`STD-TEST-002 R1–R6`):** Flag and eliminate order dependence, ambient wall-clock/locale reads (inject fixed clocks/seeds), fixed wall-clock sleeps, shared global fixtures, live third-party internet calls, and any real production PII in fixtures.
5. **Hygiene & CI Reproducibility (`STD-TEST-001 R5–R7`, `STD-SE-003 R5`):** Flag unexplained skipped/disabled tests, over-mocking of domain logic, and non-deterministic CI runner dependencies.

## 4. Output Contract

- **Design mode:** Feature-scoped `docs/testing/<feature>-test-cases.md` conforming to [templates/test-cases-template.md](../../../templates/test-cases-template.md) with 100% `AC-ID` ↔ `TC-ID` Traceability Matrix, full Field-Level Validation Checklist, Detailed Test Cases (`TC-ID | AC-ID | Category | Layer | Preconditions | Input / Steps | Expected Result | Standard`), and synthetic fixture plan.
- **Audit mode:** `[blocking]` / `[suggestion]` findings citing `STD-TEST-001..002` / `STD-SEC-002..003` + concrete refactoring steps.

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** Deterministic AAA suite with fixed clock, Testcontainers DB, `403` IDOR negative test, and synthetic PII factory -> `PASS`.
- **Negative scenario:** Test using 2-second fixed sleep, real customer email fixture, and skipped failing test -> `[blocking]` citing `STD-TEST-002 R3/R5` and `STD-TEST-001 R5`.
