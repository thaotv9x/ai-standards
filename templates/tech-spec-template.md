# Technical Specification: <Feature or Initiative Name>

- **Status:** Draft | In Review | Approved | Implemented
- **Author(s):** Name / Handle
- **Reviewers:** Tech Lead, Architecture, Security (if applicable)
- **Ticket / Epic:** `<ISSUE-ID>`
- **Last Updated:** YYYY-MM-DD

## 1. Context & Goals

- **Problem Statement:** What user or engineering problem is being solved?
- **Goals:** Measurable outcomes this design must achieve.
- **Non-Goals:** Explicitly list what is out of scope to prevent scope creep.

## 2. Functional Requirements & User Flows

- Summarize key use cases, preconditions, happy paths, and edge/failure cases.

## 3. Proposed Design

### 3.1 Architecture & Module Boundaries (`STD-ARCH-001`)
- Affected services/modules and dependency direction.
- High-level component/sequence diagram (ASCII or Mermaid).

### 3.2 API Contracts (`STD-API-001`, `STD-API-002`)
- New or modified endpoints, OpenAPI spec path, pagination, idempotency, and error codes.
- Backward-compatibility analysis.

### 3.3 Data Model & Migration Plan (`STD-DB-001`, `STD-DB-002`)
- Schema changes, indexes, constraints.
- Zero-downtime expand-and-contract steps and rollback/forward-fix plan.

### 3.4 Security & Privacy (`STD-SEC-001`, `STD-SEC-002`)
- Authentication, authorization (RBAC/ABAC & object ownership), input validation, PII handling, and secret requirements.

### 3.5 Reliability & Observability (`STD-ARCH-002`)
- Timeouts, retry/idempotency behavior, circuit breakers/fallbacks.
- Key structured log events, metrics, alerts, and trace propagation.

## 4. Alternatives Considered

| Option | Pros | Cons | Decision |
|---|---|---|---|
| Option A (Chosen) | ... | ... | Selected |
| Option B | ... | ... | Rejected because... |

## 5. Testing & Rollout Strategy (`STD-TEST-001`, `STD-TEST-002`)

- Unit, integration, contract, and negative/security tests planned.
- Feature flags, canary/phased rollout steps, and rollback triggers.

## 6. Open Questions & Risks

- [ ] Risk / open question 1 — owner & mitigation.
- [ ] Related ADRs created (if any): `<link>`
