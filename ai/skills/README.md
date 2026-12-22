# AI Skills (Model-Agnostic)

Reusable, task-oriented capabilities that any AI model or coding assistant can follow to perform recurring engineering tasks. Every skill conforms to `schemas/skill.schema.json` and cites exact Standard IDs (`STD-*`).

## Core Skills (`ai/skills/core/`)

| ID | Name | File | Purpose |
|---|---|---|---|
| `SKL-001` | `code-review` | [SKL-001-code-review.md](core/SKL-001-code-review.md) | Standards-cited PR/diff review across all domains |
| `SKL-002` | `api-contract-review` | [SKL-002-api-contract-review.md](core/SKL-002-api-contract-review.md) | OpenAPI, REST semantics, RFC 9457 & compatibility audit |
| `SKL-003` | `security-audit` | [SKL-003-security-audit.md](core/SKL-003-security-audit.md) | Secrets, AuthN/AuthZ, OWASP & supply-chain security audit |
| `SKL-004` | `tech-spec-authoring` | [SKL-004-tech-spec-authoring.md](core/SKL-004-tech-spec-authoring.md) | Authoring or critiquing Technical Specifications |
| `SKL-005` | `test-design-and-audit` | [SKL-005-test-design-and-audit.md](core/SKL-005-test-design-and-audit.md) | Test pyramid design and determinism/isolation audit |

## Stack Skills (`ai/skills/stacks/`)

| ID | Name | Stack(s) | File |
|---|---|---|---|
| `SKL-006` | `spring-boot-jpa-review` | `java-spring-boot` | [SKL-006-spring-boot-jpa-review.md](stacks/SKL-006-spring-boot-jpa-review.md) |
| `SKL-007` | `angular-component-review` | `angular` | [SKL-007-angular-component-review.md](stacks/SKL-007-angular-component-review.md) |
| `SKL-008` | `database-migration-review` | `postgresql`, `sqlserver`, `oracle`, `mysql` | [SKL-008-database-migration-review.md](stacks/SKL-008-database-migration-review.md) |
