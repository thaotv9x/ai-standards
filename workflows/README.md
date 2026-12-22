# Orchestrated Engineering Workflows (`workflows/`)

End-to-end human + AI SDLC workflows conforming to [schemas/workflow.schema.json](../schemas/workflow.schema.json), authored from [templates/workflow-template.md](../templates/workflow-template.md), and coordinated by [AGT-001 (ai-orchestrator)](../ai/agents/AGT-001-ai-orchestrator.md). Every stage handoff uses [schemas/task-envelope.schema.json](../schemas/task-envelope.schema.json) with a strict `max_repair_attempts: 2` circuit breaker and explicit Human-in-the-Loop (HITL) gates.

## Approved Workflow Catalog (7 Workflows)

| ID | Name | Version | Agents Involved | File | Primary Purpose |
|---|---|---|---|---|---|
| `WF-001` | `feature-delivery` | `1.1.0` | `AGT-001`..`AGT-008` | [feature-delivery.md](feature-delivery.md) | End-to-end feature specification, incremental build, QA verification, and PR review |
| `WF-002` | `bugfix-and-rca` | `1.1.0` | `AGT-001`, `AGT-003`..`AGT-008` | [bugfix-and-rca.md](bugfix-and-rca.md) | Deterministic reproduction, evidence-driven RCA, failing regression test, minimal fix |
| `WF-003` | `architecture-review` | `1.1.0` | `AGT-001`, `AGT-002`, `AGT-006`, `AGT-008` | [architecture-review.md](architecture-review.md) | Tech Spec & `proposed` ADR authoring, parallel security/code pre-review, Guild HITL sign-off |
| `WF-004` | `database-migration` | `1.1.0` | `AGT-001`, `AGT-005`..`AGT-008` | [database-migration.md](database-migration.md) | Expand-and-Contract DDL design, engine-accurate review, ephemeral dry-run, human production rollout |
| `WF-005` | `release-readiness` | `1.1.0` | `AGT-001`, `AGT-006`..`AGT-008` | [release-readiness.md](release-readiness.md) | Build provenance/SBOM, security SLA (`STD-SEC-002 R6`), compatibility, rollback-by-digest, human Go/No-Go |
| `WF-006` | `requirement-intake` | `1.0.0` | `AGT-001`, `AGT-002`, `AGT-006`, `AGT-007` | [requirement-intake.md](requirement-intake.md) | Untrusted ticket triage, scope/NFR/PII decomposition, PASS/FAIL acceptance criteria, human scope sign-off |
| `WF-007` | `pr-review-and-security-gate` | `1.0.0` | `AGT-001`, `AGT-006`, `AGT-008` | [pr-review-and-security-gate.md](pr-review-and-security-gate.md) | Parallel strictly read-only code review + security audit on exact `commit_sha` prior to human merge |

> **Testing Integration:** Automated testing is embedded directly across `WF-001`, `WF-002`, `WF-004`, `WF-005`, and `WF-006` via `AGT-007` (`qa-tester`) and `SKL-005` (`test-design-and-audit`) rather than split into a disconnected workflow.
