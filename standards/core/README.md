# Core Standards (Tier 1 — Language-Agnostic)

Universal engineering standards applicable across all projects, regardless of programming language, framework, or AI tool.

## Domains

| Directory | ID Prefix | Scope |
|---|---|---|
| `software-engineering/` | `STD-SE-*` | SDLC, Git workflow, branching, commits, code review, CI/CD & build reproducibility |
| `architecture/` | `STD-ARCH-*` | Modularity, boundaries, NFRs, resilience, observability |
| `coding/` | `STD-CODE-*` | Naming, readability, error handling, logging, maintainability |
| `database/` | `STD-DB-*` | Data modeling, naming, indexing, transactions, migrations |
| `api/` | `STD-API-*` | REST/event contracts, versioning, errors, pagination, compatibility |
| `security/` | `STD-SEC-*` | AuthN/AuthZ, OWASP, secrets, input validation, data privacy/PII, audit logging, AI safety |
| `testing/` | `STD-TEST-*` | Test pyramid, determinism, data isolation, contract tests, quality gates |

All documents here MUST set `layer: core` and `stacks: [all]` in frontmatter and conform to `schemas/standard.schema.json`.
