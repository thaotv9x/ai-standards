# AI-Standards Routing Index

> **Progressive Disclosure Entry Point:** Use this index to locate only the documents relevant to your current task. Do not load unrelated technology stacks into context.

## 1. Governance & Authoring

| Topic | Path | When to Read |
|---|---|---|
| Onboarding & Pilot Guide | [docs/onboarding-and-pilot-guide.md](docs/onboarding-and-pilot-guide.md) | Adopting `AI-Standards` in a downstream project |
| Authoring Guide | `governance/authoring-guide.md` | Creating or editing any standard document |
| Versioning Policy | `governance/versioning-policy.md` | Determining SemVer bump, deprecation, or migration rules |
| Contribution & Approval | `governance/contribution-and-approval.md` | Opening a PR, RFC, or reviewing standard changes |
| Standard ID Registry | `governance/standard-id-registry.yaml` | Assigning or verifying unique Standard IDs |
| Architectural Decisions | `governance/adrs/` | Understanding why system design choices were made |
| Change Proposals (RFCs) | `governance/rfcs/` | Proposing or reviewing MAJOR/cross-cutting changes |

## 2. Core Standards (Universal — Language-Agnostic)

| ID | Domain | Title | Path | Status |
|---|---|---|---|---|
| `STD-SE-001` | Software Engineering | Git Branching and Commit Conventions | [STD-SE-001](standards/core/software-engineering/STD-SE-001-git-branching-and-commits.md) | Active |
| `STD-SE-002` | Software Engineering | Code Review and Pull Request Standards | [STD-SE-002](standards/core/software-engineering/STD-SE-002-code-review-and-pull-requests.md) | Active |
| `STD-ARCH-001` | Architecture | Modularity and Dependency Boundaries | [STD-ARCH-001](standards/core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md) | Active |
| `STD-ARCH-002` | Architecture | Reliability, Resilience, and Observability | [STD-ARCH-002](standards/core/architecture/STD-ARCH-002-reliability-and-observability.md) | Active |
| `STD-CODE-001` | Coding | Naming, Readability, and Complexity Control | [STD-CODE-001](standards/core/coding/STD-CODE-001-naming-readability-and-complexity.md) | Active |
| `STD-CODE-002` | Coding | Error Handling and Defensive Boundaries | [STD-CODE-002](standards/core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) | Active |
| `STD-DB-001` | Database | Relational Schema Design and Naming Standards | [STD-DB-001](standards/core/database/STD-DB-001-schema-design-and-naming.md) | Active |
| `STD-DB-002` | Database | Database Migrations and Transaction Safety | [STD-DB-002](standards/core/database/STD-DB-002-migrations-and-transactions.md) | Active |
| `STD-API-001` | API | REST API Design, Pagination, and Versioning | [STD-API-001](standards/core/api/STD-API-001-rest-design-and-versioning.md) | Active |
| `STD-API-002` | API | API Error Contract and Backward Compatibility | [STD-API-002](standards/core/api/STD-API-002-api-error-contract-and-compatibility.md) | Active |
| `STD-SEC-001` | Security | Secrets Management and Configuration Security | [STD-SEC-001](standards/core/security/STD-SEC-001-secrets-and-configuration-security.md) | Active |
| `STD-SEC-002` | Security | Input Validation, AuthN/AuthZ, OWASP, and AI Security Controls | [STD-SEC-002](standards/core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) | Active |
| `STD-TEST-001` | Testing | Test Strategy, Pyramid, and Quality Gates | [STD-TEST-001](standards/core/testing/STD-TEST-001-test-strategy-and-pyramid.md) | Active |
| `STD-TEST-002` | Testing | Test Determinism, Speed, and Data Isolation | [STD-TEST-002](standards/core/testing/STD-TEST-002-test-determinism-and-data-isolation.md) | Active |

## 3. Technology Stack Overlays

| ID | Stack | Title | Path | Status |
|---|---|---|---|---|
| `STD-JAVA-001` | Java Spring Boot | Java and Spring Boot Architecture and Coding Conventions | [STD-JAVA-001](standards/stacks/java-spring-boot/STD-JAVA-001-spring-boot-architecture-and-conventions.md) | Active |
| `STD-JAVA-002` | Java Spring Boot | Spring Data JPA, Transactions, and Testing Standards | [STD-JAVA-002](standards/stacks/java-spring-boot/STD-JAVA-002-spring-data-jpa-and-testing.md) | Active |
| `STD-ANG-001` | Angular | Angular Architecture, TypeScript Strictness, and Reactivity | [STD-ANG-001](standards/stacks/angular/STD-ANG-001-angular-architecture-and-reactivity.md) | Active |
| `STD-ANG-002` | Angular | Angular Testing, Performance, and Bundle Budgets | [STD-ANG-002](standards/stacks/angular/STD-ANG-002-angular-testing-and-performance.md) | Active |
| `STD-PG-001` | PostgreSQL | PostgreSQL Schema, Indexing, and Safe Migration Standards | [STD-PG-001](standards/stacks/database/postgresql/STD-PG-001-postgresql-standards.md) | Active |
| `STD-MSSQL-001` | SQL Server | SQL Server Schema, T-SQL, and Safe Migration Standards | [STD-MSSQL-001](standards/stacks/database/sqlserver/STD-MSSQL-001-sqlserver-standards.md) | Active |
| `STD-ORA-001` | Oracle | Oracle Database Schema, PL/SQL, and Safe Migration Standards | [STD-ORA-001](standards/stacks/database/oracle/STD-ORA-001-oracle-standards.md) | Active |
| `STD-MYSQL-001` | MySQL / MariaDB | MySQL and MariaDB Schema, InnoDB, and Safe Migration Standards | [STD-MYSQL-001](standards/stacks/database/mysql/STD-MYSQL-001-mysql-standards.md) | Active |
| `STD-UNITY-*` | Unity (C#) | *(Reserved namespace)* | `standards/stacks/unity-csharp/` | Deferred |

## 4. AI Enablement, Workflows & Templates

| Area | Path | Status |
|---|---|---|
| AI Operating Principles | [ai/principles/ai-operating-principles.md](ai/principles/ai-operating-principles.md) | Active |
| AI Skills (Model-Agnostic) | [ai/skills/README.md](ai/skills/README.md) | Active (`SKL-001..008`: 5 core + 3 stack) |
| AI Agents (Blueprints only) | [ai/agents/README.md](ai/agents/README.md) | Deferred (Post-Phase 4) |
| SDLC Workflows | [workflows/README.md](workflows/README.md) | Active (`WF-001..005`) |
| Templates | [templates/README.md](templates/README.md) | Active (9 templates ready) |

## 5. Packaging, Schemas & Tooling

| Area | Path | Purpose |
|---|---|---|
| Profiles | [profiles/README.md](profiles/README.md) | Active (4 project-type bundles) |
| AI Tool Adapters | [adapters/README.md](adapters/README.md) | Active (`agents-md`, `antigravity`, `claude`) |
| Executable Configs | [configs/README.md](configs/README.md) | Active (Java Checkstyle, Angular TS/ESLint, SQLFluff) |
| JSON Schemas | `schemas/` | Active (automated metadata and manifest validation) |
| Automation Tools | [tools/README.md](tools/README.md) | Active (`validate-repo.mjs`, `sync-standards.mjs`, GitHub Actions CI) |
