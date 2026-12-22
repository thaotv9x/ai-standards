# WF-003: Architecture Review Workflow

- **ID:** `WF-003`
- **Status:** Active
- **Version:** `1.0.0`
- **Applies To:** New services/apps, major refactoring, cross-module boundary changes, new external dependencies, or significant data/API model shifts.
- **Key Standards:** `STD-ARCH-001`, `STD-ARCH-002`, `STD-API-001`, `STD-API-002`, `STD-DB-001`, `STD-DB-002`, `STD-SEC-001`, `STD-SEC-002`
- **Key Skills:** `SKL-004` (tech-spec-authoring), `SKL-002` (api-contract-review), `SKL-003` (security-audit)

## Stages & Quality Gates

### Stage 1 — Prepare Design Package
- **Inputs:** Problem statement, NFR targets (latency, throughput, availability, data retention).
- **Activities:** Draft Technical Specification (`templates/tech-spec-template.md`) and candidate ADR(s) (`templates/adr-template.md`) covering alternatives considered.
- **Exit Gate:** Design package includes module boundaries, API contracts, schema/migration strategy, security model, and observability plan.

### Stage 2 — Automated / AI Pre-Review Pass
- **Inputs:** Draft tech spec, OpenAPI spec, DDL drafts.
- **Activities:** Run `SKL-004`, `SKL-002`, and `SKL-003` to surface missing error contracts, unbounded pagination, missing timeouts/idempotency, or security gaps before synchronous review.
- **Exit Gate:** Checklist gaps resolved or explicitly documented as trade-offs.

### Stage 3 — Peer & Guild Architecture Review
- **Inputs:** Refined design package.
- **Activities:** Architecture Guild (plus Security/Data Guilds when applicable) reviews coupling, dependency direction (`STD-ARCH-001`), failure modes (`STD-ARCH-002`), operational cost, and backward compatibility.
- **Exit Gate:** All blocking architectural risks mitigated or accepted with explicit owner.

### Stage 4 — Record Decision (ADR) & Hand-off
- **Inputs:** Review outcome.
- **Activities:** Merge approved ADR(s) into the repository and link them from implementation tickets/PRs.
- **Exit Gate:** ADR status set to `Accepted`; implementation may begin under `WF-001`.
