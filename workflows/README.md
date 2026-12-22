# SDLC Workflows

Standardized human + AI software delivery workflows defining stage gates, inputs, outputs, and Standard IDs checked at each stage.

| ID | Workflow | File | Primary Use |
|---|---|---|---|
| `WF-001` | Feature Delivery | [feature-delivery.md](feature-delivery.md) | End-to-end delivery from requirement/spec to merged PR |
| `WF-002` | Bugfix & RCA | [bugfix-and-rca.md](bugfix-and-rca.md) | Repro -> RCA -> regression test first -> minimal fix |
| `WF-003` | Architecture Review | [architecture-review.md](architecture-review.md) | Boundary, NFR, security, and ADR review before building |
| `WF-004` | Database Migration | [database-migration.md](database-migration.md) | Zero-downtime schema evolution & engine lock safety |
| `WF-005` | Release Readiness | [release-readiness.md](release-readiness.md) | Pre-production quality, security, contract, and rollback gate |
