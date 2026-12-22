# Test Plan: <Feature / Release Name>

- **Owner:** Name / QA Lead
- **Ticket / Release:** `<ISSUE-ID / vX.Y.Z>`
- **Related Tech Spec:** `<link>`
- **Standards Referenced:** `STD-TEST-001`, `STD-TEST-002`, `STD-SEC-002`, `STD-SEC-003`, `STD-SE-003`

## 1. Objective & Scope

- **In Scope:** Features, APIs, database migrations, UI workflows, or client modules under test.
- **Out of Scope:** Unchanged areas or verification tracks covered separately.

## 2. Risk Assessment

| Area / Scenario | Risk Level | Impact if Broken | Mitigation / Test Focus |
|---|---|---|---|
| e.g., AuthZ ownership check | High | Cross-tenant data leak | Negative integration tests per role (`401`/`403`/IDOR) |
| e.g., Schema migration | High | Production downtime | Dry-run migration on anonymized schema snapshot |
| e.g., PII redaction & audit trail | High | Privacy/compliance breach | Automated log-redaction & audit-event assertions (`STD-SEC-003`) |

## 3. Test Matrix (Test Pyramid)

### 3.1 Unit Tests (`STD-TEST-001 R1`)
- Domain rules, boundary values, state transitions, error paths (deterministic clocks/seeds per `STD-TEST-002 R2`).

### 3.2 Integration & Contract Tests
- Database repositories and forward-only migration scripts against ephemeral target-engine instances.
- API request/response schemas, RFC 9457 error contracts (`UPPER_SNAKE_CASE` codes), pagination/idempotency behavior (`STD-API-001`, `STD-API-002`), auth filters, and backward compatibility diffs.

### 3.3 End-to-End / Critical User Journeys
- Focused list of high-value flows across frontend/client, backend services, and persistence.

### 3.4 Non-Functional, Security & Privacy Checks
- Authorization negative tests (`401`/`403`/IDOR), JWT/session validation, and SSRF boundary tests (`STD-SEC-002`).
- PII masking/redaction in logs/responses and audit event verification (`STD-SEC-003`).
- Timeout budgets, liveness vs. readiness isolation, and downstream failure resilience (`STD-ARCH-002`).
- Performance, memory, bundle size, and SQL query-plan budgets (`EXPLAIN`) where applicable.

## 4. Test Data & Environment Strategy (`STD-TEST-002`, `STD-SEC-003`)

- Synthetic test data generation via builders/factories (confirm zero production PII).
- Per-test state isolation and cleanup mechanism.

## 5. Entry & Exit Criteria (Quality Gates)

- **Entry:** Tech spec approved; isolated test environments and synthetic fixtures provisioned.
- **Exit (PASS / FAIL Gate):**
  - [ ] 100% of required CI unit, integration, contract, and reproducible-build checks green (`STD-SE-003`, `STD-TEST-001`).
  - [ ] Zero unresolved Critical/High defects or overdue Critical/High security vulnerabilities (`STD-SEC-002 R6`).
  - [ ] Zero unexplained skipped/disabled tests (`STD-TEST-001 R5`).
  - [ ] Zero flaky/order-dependent tests, fixed wall-clock sleeps, or live external internet dependencies (`STD-TEST-002 R1–R6`).
  - [ ] Target coverage threshold met on new/changed production code (`STD-TEST-001 R7`).
