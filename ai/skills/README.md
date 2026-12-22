# AI Skills (Model-Agnostic)

Reusable, task-oriented capabilities that any AI model or coding assistant can follow to perform recurring engineering tasks. Every skill conforms to [schemas/skill.schema.json](../../schemas/skill.schema.json), follows [templates/skill-doc-template.md](../../templates/skill-doc-template.md), and cites exact Standard IDs (`STD-*`).

## Core Skills (`ai/skills/core/`)

| ID | Name | Version | Primary Agents | File | Purpose |
|---|---|---|---|---|---|
| `SKL-001` | `code-review` | `1.1.0` | `AGT-008`, `AGT-003`, `AGT-004` | [SKL-001-code-review.md](core/SKL-001-code-review.md) | Standards-cited PR/diff review across all domains |
| `SKL-002` | `api-contract-review` | `1.1.0` | `AGT-002`, `AGT-008`, `AGT-003` | [SKL-002-api-contract-review.md](core/SKL-002-api-contract-review.md) | OpenAPI, REST semantics, pagination, idempotency, RFC 9457 & compatibility audit |
| `SKL-003` | `security-audit` | `1.1.0` | `AGT-006` | [SKL-003-security-audit.md](core/SKL-003-security-audit.md) | Secrets, AuthN/AuthZ, OWASP, PII/privacy, audit logging & supply-chain security audit |
| `SKL-004` | `tech-spec-authoring` | `1.1.0` | `AGT-002` | [SKL-004-tech-spec-authoring.md](core/SKL-004-tech-spec-authoring.md) | Authoring or critiquing Technical Specifications & ADRs |
| `SKL-005` | `test-design-and-audit` | `1.1.0` | `AGT-007`, `AGT-003`, `AGT-004` | [SKL-005-test-design-and-audit.md](core/SKL-005-test-design-and-audit.md) | Test pyramid design, determinism/isolation audit & real command evidence verification |
| `SKL-009` | `requirement-analysis` | `1.0.0` | `AGT-001`, `AGT-002` | [SKL-009-requirement-analysis.md](core/SKL-009-requirement-analysis.md) | Decomposing requests into scope, NFR budgets, PII classification & PASS/FAIL acceptance criteria |
| `SKL-010` | `refactoring-and-rca` | `1.0.0` | `AGT-003`, `AGT-004`, `AGT-005` | [SKL-010-refactoring-and-rca.md](core/SKL-010-refactoring-and-rca.md) | Evidence-driven root cause analysis (RCA) and behavior-preserving refactoring |
| `SKL-011` | `documentation-authoring` | `1.0.0` | `AGT-002`, `AGT-001`, `AGT-003..005` | [SKL-011-documentation-authoring.md](core/SKL-011-documentation-authoring.md) | Shared documentation authoring & synchronization (READMEs, ADRs, runbooks, PR summaries) |

## Stack Skills (`ai/skills/stacks/`)

| ID | Name | Version | Stack(s) | Primary Agents | File |
|---|---|---|---|---|---|
| `SKL-006` | `spring-boot-jpa-review` | `1.1.0` | `java-spring-boot` | `AGT-003`, `AGT-008`, `AGT-006` | [SKL-006-spring-boot-jpa-review.md](stacks/SKL-006-spring-boot-jpa-review.md) |
| `SKL-007` | `angular-component-review` | `1.1.0` | `angular` | `AGT-004`, `AGT-008`, `AGT-006` | [SKL-007-angular-component-review.md](stacks/SKL-007-angular-component-review.md) |
| `SKL-008` | `database-migration-review` | `1.1.0` | `postgresql`, `sqlserver`, `oracle`, `mysql` | `AGT-005`, `AGT-008`, `AGT-006` | [SKL-008-database-migration-review.md](stacks/SKL-008-database-migration-review.md) |

## Authoring New Skills

1. Register the next sequential `SKL-NNN` ID in [governance/standard-id-registry.yaml](../../governance/standard-id-registry.yaml).
2. Start from [templates/skill-doc-template.md](../../templates/skill-doc-template.md).
3. Validate with `node tools/validate/validate-repo.mjs`.
