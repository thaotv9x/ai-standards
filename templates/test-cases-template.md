# Feature Test Cases: <Feature / Module Name>

- **Feature / Ticket:** `<FEATURE-ID / ISSUE-ID>`
- **Owner Agent:** `AGT-007` (`qa-tester`)
- **Related Requirement Brief / Tech Spec:** `<link-to-spec>`
- **Target File Path:** `docs/testing/<feature-slug>-test-cases.md`
- **Standards Referenced:** `STD-TEST-001`, `STD-TEST-002`, `STD-API-001`, `STD-API-002`, `STD-CODE-002`, `STD-SEC-002`, `STD-SEC-003`

## 1. Traceability Matrix (`AC-ID` ↔ `TC-ID`)

Every Acceptance Criterion (`AC-ID`) from the Requirement Brief / Tech Spec MUST map to at least one `TC-ID` covering happy, negative/validation, and security paths before implementation starts.

| AC-ID | Requirement Summary | Covered By (`TC-ID`s) | Coverage Status |
|---|---|---|---|
| `AC-01` | Example: Create entity with valid payload | `TC-001`, `TC-002`, `TC-003`, `TC-004` | Covered |
| `AC-02` | Example: Enforce RBAC & ownership boundary | `TC-007`, `TC-008` | Covered |

## 2. Field-Level Validation & Edge-Case Coverage Checklist

Review **every** input field (Form, API payload, query param, path param) against the 7 mandatory categories below before finalizing Section 3:

- [ ] **Required fields:** missing key (`undefined`), `null`, empty string `""`, whitespace-only `"   "` -> `400/422` RFC 9457 error identifying the exact field.
- [ ] **Optional fields (e.g., phone, note, tax code):**
  - Omitted / `null` / `""` -> `PASS` (allowed).
  - Provided with invalid format (e.g., non-numeric phone, wrong length/pattern) -> `400/422` `FAIL`.
  - Provided with valid format -> `PASS` and persisted normalized.
- [ ] **Date / DateTime fields (e.g., DOB, start/end dates):** wrong format (non-ISO-8601), invalid calendar dates (`2026-02-30`, non-leap `2025-02-29` vs leap `2024-02-29`), cross-field violations (`endDate < startDate`), future/past domain constraints, UTC timezone handling.
- [ ] **String fields (e.g., name, email, code):** boundary lengths (`min - 1`, `min`, `max`, `max + 1`), UTF-8/Unicode diacritics, leading/trailing whitespace, XSS (`<script>`) and SQLi (`' OR '1'='1`) payloads.
- [ ] **Numeric / Monetary fields (e.g., salary, amount, count):** negative values, `0`, `> max`, non-numeric string type mismatch, decimal scale/rounding precision.
- [ ] **Enum / Foreign-Key references (e.g., status, departmentId):** unknown enum value, non-existent ID (`404/422`), soft-deleted or inactive parent reference.
- [ ] **State Transitions, Concurrency & Pagination:** illegal state transition (`409`), duplicate unique key (`409`), concurrent/duplicate write (`Idempotency-Key` replay & payload conflict), pagination bounds (`page=0`, `size=0`, `size > 100`, invalid `sort` field).

## 3. Detailed Test Cases

> **Categories:** `Happy` | `Required` | `Optional` | `Date/Time` | `Boundary` | `Negative` | `Security/AuthZ` | `PII/Audit` | `Concurrency/State`
> **Layers:** `Unit` | `Integration` | `Contract` | `E2E`

| TC-ID | AC-ID | Category | Layer | Preconditions | Input / Steps | Expected Result (`PASS`) | Standard |
|---|---|---|---|---|---|---|---|
| `TC-001` | `AC-01` | Happy | Integration | Authenticated authorized user | Submit valid payload with required + optional fields | `201 Created`, persisted accurately, DTO matches contract | `STD-API-001` |
| `TC-002` | `AC-01` | Required | Unit | — | Omit required field / send `null` / send `"   "` | `400/422` RFC 9457 error with stable `UPPER_SNAKE_CASE` code | `STD-API-002` |
| `TC-003` | `AC-01` | Optional | Unit | — | Omit optional `phone` (`null`), then retry with invalid `phone="abc12"` | `null` -> `PASS`; invalid format -> `400/422` validation error | `STD-CODE-002` |
| `TC-004` | `AC-01` | Date/Time | Unit | Fixed clock injected | Send `dob="31/12/2026"`, `"2026-02-30"`, and `endDate < startDate` | Rejected with `400/422` field error; no unhandled exception | `STD-TEST-002` |
| `TC-005` | `AC-01` | Boundary | Unit | — | Send string length `max + 1`, negative number, and `size=1000` | Rejected with `400/422`; collection cap `<= 100` enforced | `STD-API-001` |
| `TC-006` | `AC-01` | Negative | Integration | Existing record with same unique key | Submit duplicate key / illegal state transition | `409 Conflict` with stable error code; no partial write | `STD-API-002` |
| `TC-007` | `AC-02` | Security/AuthZ | Integration | Unauthenticated caller & non-owner user | Call endpoint without token, then with another user's resource ID | `401 Unauthorized` (no token) and `403 Forbidden` (IDOR blocked) | `STD-SEC-002` |
| `TC-008` | `AC-02` | PII/Audit | Integration | Record contains `Restricted` PII | Perform create/update and inspect application logs + audit store | Raw PII redacted/masked in logs; audit event recorded | `STD-SEC-003` |

## 4. Synthetic Test Data & Isolation (`STD-TEST-002`, `STD-SEC-003`)

- **Fixtures:** Synthetic builder/factory data only (zero production PII).
- **Determinism:** Fixed clock/timezone and deterministic random seeds; zero fixed wall-clock sleeps; zero outbound live internet calls.
- **Isolation:** Per-test transaction rollback or clean ephemeral database container.

## 5. Pre-Implementation HITL Sign-Off

- [ ] 100% of `AC-ID` entries in Section 1 are mapped to `TC-ID`s.
- [ ] All 7 field-level & edge-case categories in Section 2 have been evaluated for this feature.
- [ ] Human Owner approved this feature test-case specification alongside the Tech Spec prior to Stage 3 implementation.

## 6. Test Execution Results & Evidence (Filled in Stage 4 — `test-and-verify`)

`AGT-007` MUST update this section after executing the automated test suite on the exact `commit_sha`. Claiming `PASS` without verbatim command evidence and `exit_code: 0` is strictly prohibited (`STD-TEST-001`).

- **Tested Commit SHA:** `<7-40 hex git commit_sha>`
- **Executed At (UTC):** `<YYYY-MM-DDTHH:MM:SSZ>`
- **Live App / API Base URL (for E2E & API verification):** `<e.g., http://127.0.0.1:4200 / http://127.0.0.1:8080>`
- **Evidence Directory:** `docs/testing/evidence/<feature-slug>/`
- **Executed Commands & Exit Codes:**
  - `<e.g., mvn test -Dtest=Employee*Test>` → `exit_code: 0`
  - `<e.g., npm test -- --watch=false>` → `exit_code: 0`
  - `<e.g., npx playwright test e2e/employee.spec.ts>` → `exit_code: 0`
- **Summary Counts:** `Total: <N> | Passed: <N> | Failed: <0> | Skipped: <0>`

| TC-ID | Automated Test File / Method | Actual Result | Status | Evidence (Log / Report / Screenshot / Trace) |
|---|---|---|---|---|
| `TC-001` | `EmployeeControllerIT#createEmployee_valid_returns201` | Returned `201 Created`, persisted record matched DTO | `PASS` | `surefire-reports/TEST-EmployeeControllerIT.xml` (`exit 0`) |
| `TC-002` | `EmployeeValidatorTest#missingRequiredFields_returns422` | Returned `422` with RFC 9457 field errors | `PASS` | `surefire-reports/TEST-EmployeeValidatorTest.xml` (`exit 0`) |
| `TC-003` | `EmployeeValidatorTest#optionalPhone_nullPasses_invalidFails` | `null` passed; `"abc12"` returned `422` | `PASS` | `surefire-reports/TEST-EmployeeValidatorTest.xml` (`exit 0`) |
| `TC-004` | `EmployeeValidatorTest#dateValidation_formatCalendarCrossField` | Rejected `"31/12/2026"`, `"2026-02-30"`, `endDate < startDate` | `PASS` | `surefire-reports/TEST-EmployeeValidatorTest.xml` (`exit 0`) |
| `TC-007` | `EmployeeSecurityIT#unauthenticated401_and_idor403` | `401` without token; `403` on cross-user access | `PASS` | `surefire-reports/TEST-EmployeeSecurityIT.xml` (`exit 0`) |
| `TC-008` | `EmployeeAuditIT#piiRedactedInLogs_and_auditRecorded` | Zero raw PII in captured logs; audit entry verified | `PASS` | `surefire-reports/TEST-EmployeeAuditIT.xml` (`exit 0`) |
| `TC-009` | `e2e/employee.spec.ts#createAndValidateFormInBrowser` | UI displayed inline date/phone errors, then saved valid record | `PASS` | `docs/testing/evidence/<feature-slug>/TC-009.png` (`exit 0`) |

