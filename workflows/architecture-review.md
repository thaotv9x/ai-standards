---
id: WF-003
name: architecture-review
title: Architecture Review Workflow
status: active
version: 1.1.0
applies_to:
  - new-service
  - major-refactoring
  - cross-domain-change
  - api-or-schema-shift
orchestrator: AGT-001
agents_involved:
  - AGT-001
  - AGT-002
  - AGT-006
  - AGT-008
standards_referenced:
  - STD-ARCH-001
  - STD-ARCH-002
  - STD-API-001
  - STD-API-002
  - STD-DB-001
  - STD-DB-002
  - STD-SEC-001
  - STD-SEC-002
  - STD-SEC-003
  - STD-SE-003
skills_referenced:
  - SKL-002
  - SKL-003
  - SKL-004
  - SKL-009
  - SKL-011
stages:
  - prepare-design-package
  - parallel-pre-review
  - guild-architecture-review
  - record-decision-and-handoff
hitl_gates:
  - Architecture, Security, and Data Guild sign-off on all blocking trade-offs
  - Explicit human acceptance of every ADR (AGT-002 cannot self-approve ADRs)
  - Approval of any new external dependency, datastore, or cross-domain integration
max_repair_attempts: 2
owner: standards-maintainers
---

# WF-003: Architecture Review Workflow

## 1. Purpose & Applicability

Structured review workflow for new services/applications, major refactoring, cross-module boundary changes, new external dependencies, or significant data/API model shifts. Ensures architectural, API, privacy/PII, and security trade-offs are explicitly vetted before implementation begins under [WF-001](feature-delivery.md).

## 2. Stages, Agent Ownership & Handoff Contracts

Every stage transition MUST exchange validated `TaskEnvelope` and `ResultEnvelope` payloads conforming to [schemas/task-envelope.schema.json](../schemas/task-envelope.schema.json).

### Stage 1 — `prepare-design-package`
- **Owner Agent:** `AGT-002` (`solution-architect`) | **Execution Mode:** Sequential
- **Inputs:** Approved Requirement Brief ([WF-006](requirement-intake.md)), NFR targets (latency, throughput, availability, retention), current system context.
- **Skills & Standards:** `SKL-004`, `SKL-009`, `SKL-011`; `STD-ARCH-001`, `STD-ARCH-002`, `STD-API-001`, `STD-API-002`, `STD-DB-001`, `STD-SEC-003`.
- **Activities:** Author Technical Specification ([templates/tech-spec-template.md](../templates/tech-spec-template.md)), OpenAPI contract draft, schema/migration outline, and `proposed` ADR(s) ([templates/adr-template.md](../templates/adr-template.md)) with explicit alternatives considered.
- **Expected Outputs & Exit Gate:** Complete design package covering module boundaries, API contracts, data classification/PII handling, resilience/observability budgets, and rollback strategy.

### Stage 2 — `parallel-pre-review`
- **Owner Agents:** `AGT-006` (`security-reviewer`) + `AGT-008` (`code-reviewer`) | **Execution Mode:** Parallel read-only review
- **Inputs:** Draft design package, OpenAPI spec, DDL drafts pinned to `commit_sha`.
- **Skills & Standards:** `SKL-003`, `SKL-002`, `SKL-004`; `STD-SEC-001`, `STD-SEC-002`, `STD-SEC-003`, `STD-API-001`, `STD-API-002`, `STD-ARCH-001`.
- **Activities:** Concurrently audit for threat-model gaps, PII/audit omissions, unbounded pagination, missing RFC 9457 error contracts, missing timeouts/idempotency, and dependency-direction violations.
- **Expected Outputs & Exit Gate:** All `[blocking]` pre-review findings addressed by `AGT-002` (<= 2 revision rounds) or explicitly logged as trade-offs for human decision.

### Stage 3 — `guild-architecture-review`
- **Owner:** Human Architecture Guild (+ Security/Data Guilds when applicable), facilitated by `AGT-001` | **Execution Mode:** Human-in-the-Loop Gate (`NEEDS_HUMAN_APPROVAL`)
- **Inputs:** Refined design package + read-only review Result Envelopes from `AGT-006` and `AGT-008`.
- **Activities:** Human reviewers evaluate coupling, dependency direction (`STD-ARCH-001`), failure modes (`STD-ARCH-002`), operational cost, security posture, and backward compatibility.
- **Expected Outputs & Exit Gate:** Explicit human approval or rejection with named owners for any accepted risks.

### Stage 4 — `record-decision-and-handoff`
- **Owner Agent:** `AGT-002` (`solution-architect`) for updating doc references + Human Owner for ADR acceptance & merge | **Execution Mode:** Sequential
- **Inputs:** Human Guild review decision.
- **Skills & Standards:** `SKL-011`; `STD-SE-001`, `STD-SE-002`.
- **Activities:** Record human acceptance status (`Accepted`) on the ADR, link ADR from implementation tickets, and hand off approved contracts to `AGT-001` to initiate [WF-001](feature-delivery.md).
- **Expected Outputs & Exit Gate:** Human-approved ADR merged; implementation unlocked under `WF-001`.

## 3. Mandatory Human-in-the-Loop (HITL) Gates

1. Acceptance or rejection of every `proposed` ADR and Technical Specification (`AGT-002` is strictly prohibited from self-approving).
2. Approval of any new external vendor/dependency, database engine, or cross-domain trust boundary.
3. Resolution of any unresolved conflict between `AGT-002`, `AGT-006`, and `AGT-008` after 2 revision rounds.
