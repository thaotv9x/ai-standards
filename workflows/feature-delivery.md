# WF-001: Feature Delivery Workflow

- **ID:** `WF-001`
- **Status:** Active
- **Version:** `1.0.0`
- **Applies To:** New features and non-trivial enhancements across backend, frontend, and fullstack projects.
- **Key Standards:** `STD-SE-001`, `STD-SE-002`, `STD-ARCH-001`, `STD-ARCH-002`, `STD-CODE-001`, `STD-CODE-002`, `STD-SEC-001`, `STD-SEC-002`, `STD-TEST-001`, `STD-TEST-002`
- **Key Skills:** `SKL-004` (tech-spec-authoring), `SKL-005` (test-design-and-audit), `SKL-001` (code-review)

## Stages & Quality Gates

### Stage 1 — Clarify & Specify
- **Inputs:** Product requirement / ticket, existing domain context.
- **Activities:** Clarify edge cases and non-goals; for non-trivial changes, author a Technical Specification using `templates/tech-spec-template.md` (optionally assisted by `SKL-004`).
- **Exit Gate:** Requirements, API/DB contracts, security boundaries, and acceptance criteria are unambiguous and approved.

### Stage 2 — Plan & Branch
- **Inputs:** Approved scope / tech spec.
- **Activities:** Break work into small, vertical, reviewable increments; create a short-lived feature branch per `STD-SE-001 R2`.
- **Exit Gate:** Branch created; implementation plan identifies exact modules, migrations, and test cases.

### Stage 3 — Implement Incrementally
- **Inputs:** Plan + relevant Core & Stack standards.
- **Activities:** Implement contract-first (OpenAPI / DB migration -> domain/service -> controller/UI) respecting dependency boundaries (`STD-ARCH-001`), error handling (`STD-CODE-002`), and security defaults (`STD-SEC-001`, `STD-SEC-002`).
- **Exit Gate:** Code compiles cleanly with zero linter/formatter errors.

### Stage 4 — Test & Verify
- **Inputs:** Implemented code + acceptance criteria.
- **Activities:** Write deterministic unit, integration, and contract tests covering happy, negative, and authorization paths (`STD-TEST-001`, `STD-TEST-002`, `SKL-005`). Run full relevant local/CI checks.
- **Exit Gate:** All new and existing tests pass with zero unexplained skipped tests.

### Stage 5 — Self-Review & Pull Request
- **Inputs:** Verified diff.
- **Activities:** Run an AI-assisted self-review pass (`SKL-001` + applicable stack skill `SKL-006`/`SKL-007`/`SKL-008`) and resolve `[blocking]` findings. Open a PR using `templates/pr-template.md` with a Conventional Commit title (`STD-SE-001 R3`).
- **Exit Gate:** Human reviewer + required `CODEOWNERS` approve and all CI gates pass (`STD-SE-002`).
