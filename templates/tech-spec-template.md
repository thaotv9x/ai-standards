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

### 3.1 Architecture, Module Boundaries & Dependencies (`STD-ARCH-001`)
- Affected services/modules, dependency direction, and impacted downstream/upstream consumers.
- High-level component/sequence diagram (ASCII or Mermaid).

### 3.2 API Contracts (`STD-API-001`, `STD-API-002`)
- New or modified endpoints, OpenAPI spec path, canonical pagination, `Idempotency-Key` behavior, and RFC 9457 `UPPER_SNAKE_CASE` error codes.
- Backward-compatibility and deprecation/sunset analysis (RFC 9745 / RFC 8594).

### 3.3 Data Model & Migration Plan (`STD-DB-001`, `STD-DB-002`)
- Schema changes, <= 63-byte ASCII names, indexes, constraints, UTC timestamps.
- Zero-downtime expand-and-contract steps and rollback/forward-fix plan.

### 3.4 Security, Data Privacy & Audit Logging (`STD-SEC-001`, `STD-SEC-002`, `STD-SEC-003`)
- Authentication, authorization (RBAC/ABAC & object ownership), JWT/session/SSRF controls, and secret requirements.
- Data classification (`Public` / `Internal` / `Confidential` / `Restricted`), PII minimization, encryption at rest/in transit, masking/redaction, retention/deletion policy, and tamper-evident audit trail events.

### 3.5 Reliability & Observability (`STD-ARCH-002`)
- Outbound timeout budgets, idempotent retry limits, liveness vs. readiness probe behavior, and circuit breakers/fallbacks.
- Key structured log events (PII/secret redacted), golden-signal metrics, alerts, and trace propagation.

## 4. Alternatives Considered

| Option | Pros | Cons | Decision |
|---|---|---|---|
| Option A (Chosen) | ... | ... | Selected |
| Option B | ... | ... | Rejected because... |

## 5. Testing, CI/CD & Rollout Strategy (`STD-TEST-001`, `STD-TEST-002`, `STD-SE-003`)

- Unit, integration, contract, privacy/redaction, and negative/security tests planned.
- Immutable artifact promotion across environments, feature flags, canary/phased rollout steps, and rollback-by-digest triggers.

## 6. Open Questions & Risks

- [ ] Risk / open question 1 — owner & mitigation.
- [ ] Related ADRs created (if any): `<link>`
