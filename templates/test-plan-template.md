# Test Plan: <Feature / Release Name>

- **Owner:** Name / QA Lead
- **Ticket / Release:** `<ISSUE-ID / vX.Y.Z>`
- **Related Tech Spec:** `<link>`
- **Standards Referenced:** `STD-TEST-001`, `STD-TEST-002`, `STD-SEC-002`

## 1. Objective & Scope

- **In Scope:** Features, APIs, migrations, UI flows, or client scenes under test.
- **Out of Scope:** Areas unchanged or covered by separate verification tracks.

## 2. Risk Assessment

| Area / Scenario | Risk Level | Impact if Broken | Mitigation / Test Focus |
|---|---|---|---|
| e.g., AuthZ ownership check | High | Cross-tenant data leak | Negative integration tests per role |
| e.g., Schema migration | High | Production downtime | Dry-run migration on anonymized snapshot |

## 3. Test Matrix (Test Pyramid)

### 3.1 Unit Tests (`STD-TEST-001 R1`)
- Domain rules, boundary values, state transitions, error paths (deterministic clocks/seeds per `STD-TEST-002`).

### 3.2 Integration & Contract Tests
- Database repositories & migration up/verify scripts (Testcontainers / ephemeral DB).
- API request/response schemas, RFC 9457 error contracts, auth filters, and backward compatibility (`oasdiff`).

### 3.3 End-to-End / Critical User Journeys
- Focused list of high-value flows across frontend/client + backend + database.

### 3.4 Non-Functional & Security Checks
- Authorization negative tests (401/403/IDOR).
- Timeout / downstream failure handling (`STD-ARCH-002`).
- Performance / memory / query-plan budgets where applicable (e.g., Unity GC frame budget, SQL EXPLAIN checks).

## 4. Test Data & Environment Strategy (`STD-TEST-002`)

- Synthetic data generation approach (confirm zero production PII).
- Isolation and cleanup mechanism between test runs.

## 5. Entry & Exit Criteria (Quality Gates)

- **Entry:** Tech spec approved; environments/fixtures provisioned.
- **Exit:**
  - [ ] 100% of required CI unit, integration, and contract suites green.
  - [ ] Zero unresolved Critical/High defects or security findings.
  - [ ] No unexplained skipped tests (`STD-TEST-001 R5`).
  - [ ] Coverage threshold met on changed production code.
