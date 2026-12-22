# AI-Standards Routing Index

> **Progressive Disclosure Entry Point:** Use this index to locate only the documents relevant to your current task. Do not load unrelated technology stacks into context.
>
> **Governance Note:** Phase 1 (Foundation & Governance), Phase 2 (16 Core Standards & Templates), Phase 3 (15 Technology Stack Standards across 6 active groups; Unity deferred, SQLFluff AM04 local runtime deferred), and Phase 4 (8 AI Agents, 11 Skills, 7 Workflows, Orchestration/Model/MCP Policies, Evaluation Benchmarks, Adapters v2.0.0) are formally accepted and merged on `main`. Phase 5 (Validation & Integration: adapter stale-file cleanup, CI hardening, executable runtime/workflow/approval guards, tamper-evident audit logger, offline E2E simulator, offline evaluation harness, sandbox & local MCP templates) is implemented on `phase5/validation-integration` pending formal human acceptance.

## 1. Governance & Authoring

| Topic | Path | When to Read |
|---|---|---|
| Onboarding & Pilot Guide | [docs/onboarding-and-pilot-guide.md](docs/onboarding-and-pilot-guide.md) | Adopting `AI-Standards` in a downstream project (all 8 profiles & Agent paths) |
| Authoring Guide | [governance/authoring-guide.md](governance/authoring-guide.md) | Creating or editing any standard, agent, skill, or workflow document |
| Versioning Policy | [governance/versioning-policy.md](governance/versioning-policy.md) | Determining SemVer bump, deprecation, or migration rules |
| Contribution & Approval | [governance/contribution-and-approval.md](governance/contribution-and-approval.md) | Opening a PR, RFC, or reviewing standard changes |
| Standard ID Registry | [governance/standard-id-registry.yaml](governance/standard-id-registry.yaml) | Assigning or verifying unique IDs (`STD-*`, `AGT-*`, `SKL-*`, `WF-*`) |
| Architectural Decisions | [governance/adrs/README.md](governance/adrs/README.md) | Understanding why system design choices were made |
| Change Proposals (RFCs) | [governance/rfcs/README.md](governance/rfcs/README.md) | Proposing or reviewing MAJOR/cross-cutting changes |

## 2. Core Standards (Universal — Language-Agnostic)

> *Phase 2 deliverables — 16 Core Standards accepted and merged on `main`.*

| ID | Domain | Title | Path | Doc Status |
|---|---|---|---|---|
| `STD-SE-001` | Software Engineering | Git Branching and Commit Conventions | [STD-SE-001](standards/core/software-engineering/STD-SE-001-git-branching-and-commits.md) | Accepted (Phase 2) |
| `STD-SE-002` | Software Engineering | Code Review and Pull Request Standards | [STD-SE-002](standards/core/software-engineering/STD-SE-002-code-review-and-pull-requests.md) | Accepted (Phase 2) |
| `STD-SE-003` | Software Engineering | CI/CD & Build Reproducibility | [STD-SE-003](standards/core/software-engineering/STD-SE-003-ci-cd-and-build-reproducibility.md) | Accepted (Phase 2) |
| `STD-ARCH-001` | Architecture | Modularity and Dependency Boundaries | [STD-ARCH-001](standards/core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md) | Accepted (Phase 2) |
| `STD-ARCH-002` | Architecture | Reliability, Resilience, and Observability | [STD-ARCH-002](standards/core/architecture/STD-ARCH-002-reliability-and-observability.md) | Accepted (Phase 2) |
| `STD-CODE-001` | Coding | Naming, Readability, and Complexity Control | [STD-CODE-001](standards/core/coding/STD-CODE-001-naming-readability-and-complexity.md) | Accepted (Phase 2) |
| `STD-CODE-002` | Coding | Error Handling and Defensive Boundaries | [STD-CODE-002](standards/core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) | Accepted (Phase 2) |
| `STD-DB-001` | Database | Relational Schema Design and Naming Standards | [STD-DB-001](standards/core/database/STD-DB-001-schema-design-and-naming.md) | Accepted (Phase 2) |
| `STD-DB-002` | Database | Database Migrations and Transaction Safety | [STD-DB-002](standards/core/database/STD-DB-002-migrations-and-transactions.md) | Accepted (Phase 2) |
| `STD-API-001` | API | REST API Design, Pagination, and Versioning | [STD-API-001](standards/core/api/STD-API-001-rest-design-and-versioning.md) | Accepted (Phase 2) |
| `STD-API-002` | API | API Error Contract and Backward Compatibility | [STD-API-002](standards/core/api/STD-API-002-api-error-contract-and-compatibility.md) | Accepted (Phase 2) |
| `STD-SEC-001` | Security | Secrets Management and Configuration Security | [STD-SEC-001](standards/core/security/STD-SEC-001-secrets-and-configuration-security.md) | Accepted (Phase 2) |
| `STD-SEC-002` | Security | Input Validation, AuthN/AuthZ, OWASP, and AI Security Controls | [STD-SEC-002](standards/core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) | Accepted (Phase 2) |
| `STD-SEC-003` | Security | Data Privacy, PII Classification & Audit Logging | [STD-SEC-003](standards/core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) | Accepted (Phase 2) |
| `STD-TEST-001` | Testing | Test Strategy, Pyramid, and Quality Gates | [STD-TEST-001](standards/core/testing/STD-TEST-001-test-strategy-and-pyramid.md) | Accepted (Phase 2) |
| `STD-TEST-002` | Testing | Test Determinism, Speed, and Data Isolation | [STD-TEST-002](standards/core/testing/STD-TEST-002-test-determinism-and-data-isolation.md) | Accepted (Phase 2) |

## 3. Technology Stack Overlays

> *Phase 3 deliverables — 15 Stack Standards across 6 active technology groups (Unity deferred), governed by [VERSION-POLICY.md](standards/stacks/VERSION-POLICY.md); accepted and merged on `main` (with documented SQLFluff AM04 runtime deferral).*

| ID | Stack | Title | Path | Doc Status |
|---|---|---|---|---|
| `STD-JAVA-001` | Java Spring Boot | Java and Spring Boot Architecture and Coding Conventions | [STD-JAVA-001](standards/stacks/java-spring-boot/STD-JAVA-001-spring-boot-architecture-and-conventions.md) | Accepted (Phase 3) |
| `STD-JAVA-002` | Java Spring Boot | Spring Data JPA, Transactions, and Testing Standards | [STD-JAVA-002](standards/stacks/java-spring-boot/STD-JAVA-002-spring-data-jpa-and-testing.md) | Accepted (Phase 3) |
| `STD-JAVA-003` | Java Spring Boot | Spring Security, Authentication, Authorization, and Audit Integration | [STD-JAVA-003](standards/stacks/java-spring-boot/STD-JAVA-003-spring-security-authn-authz-and-audit.md) | Accepted (Phase 3) |
| `STD-JAVA-004` | Java Spring Boot | Java Concurrency, Async Execution, JDBC Performance, and Build Governance | [STD-JAVA-004](standards/stacks/java-spring-boot/STD-JAVA-004-concurrency-jdbc-and-build-governance.md) | Accepted (Phase 3) |
| `STD-ANG-001` | Angular | Angular Architecture, TypeScript Strictness, and Reactivity | [STD-ANG-001](standards/stacks/angular/STD-ANG-001-angular-architecture-and-reactivity.md) | Accepted (Phase 3) |
| `STD-ANG-002` | Angular | Angular Testing, Performance, and Bundle Budgets | [STD-ANG-002](standards/stacks/angular/STD-ANG-002-angular-testing-and-performance.md) | Accepted (Phase 3) |
| `STD-ANG-003` | Angular | Angular State Management, Reactive Forms, Routing Security, and Build Governance | [STD-ANG-003](standards/stacks/angular/STD-ANG-003-state-forms-security-and-build-governance.md) | Accepted (Phase 3) |
| `STD-PG-001` | PostgreSQL | PostgreSQL Schema, Data Types, and Safe Migration Standards | [STD-PG-001](standards/stacks/database/postgresql/STD-PG-001-postgresql-standards.md) | Accepted (Phase 3) |
| `STD-PG-002` | PostgreSQL | PostgreSQL Indexing, Concurrency, Operations, Backup, and Security | [STD-PG-002](standards/stacks/database/postgresql/STD-PG-002-postgresql-indexing-concurrency-ops.md) | Accepted (Phase 3) |
| `STD-MYSQL-001` | MySQL / MariaDB | MySQL and MariaDB Schema, InnoDB, and Safe Migration Standards | [STD-MYSQL-001](standards/stacks/database/mysql/STD-MYSQL-001-mysql-standards.md) | Accepted (Phase 3) |
| `STD-MYSQL-002` | MySQL / MariaDB | MySQL & MariaDB Indexing, InnoDB Concurrency, Operations, Backup, and Security | [STD-MYSQL-002](standards/stacks/database/mysql/STD-MYSQL-002-mysql-indexing-concurrency-ops.md) | Accepted (Phase 3) |
| `STD-MSSQL-001` | SQL Server | SQL Server Schema, T-SQL, and Safe Migration Standards | [STD-MSSQL-001](standards/stacks/database/sqlserver/STD-MSSQL-001-sqlserver-standards.md) | Accepted (Phase 3) |
| `STD-MSSQL-002` | SQL Server | SQL Server Indexing, T-SQL Procedures, Concurrency, Backup, and Security | [STD-MSSQL-002](standards/stacks/database/sqlserver/STD-MSSQL-002-sqlserver-indexing-procedures-ops.md) | Accepted (Phase 3) |
| `STD-ORA-001` | Oracle | Oracle Database Schema, Bind Variables, and Safe Migration Standards | [STD-ORA-001](standards/stacks/database/oracle/STD-ORA-001-oracle-standards.md) | Accepted (Phase 3) |
| `STD-ORA-002` | Oracle | Oracle Indexing, PL/SQL, Partitioning, Concurrency, Backup, and Security | [STD-ORA-002](standards/stacks/database/oracle/STD-ORA-002-oracle-indexing-plsql-ops.md) | Accepted (Phase 3) |
| `STD-UNITY-*` | Unity (C#) | *(Reserved namespace — excluded from active stacks)* | [standards/stacks/README.md](standards/stacks/README.md) | Deferred / Reserved |

## 4. AI Enablement, Orchestration, Workflows & Templates

| Area | Path | Implementation Status |
|---|---|---|
| AI Operating Principles | [ai/principles/ai-operating-principles.md](ai/principles/ai-operating-principles.md) | Accepted (Phase 4) |
| Canonical AI Agents | [ai/agents/README.md](ai/agents/README.md) | Accepted (Phase 4 — `AGT-001..008`) |
| AI Skills (Model-Agnostic) | [ai/skills/README.md](ai/skills/README.md) | Accepted (Phase 4 — `SKL-001..011`) |
| Multi-Agent Orchestration | [ai/orchestration/README.md](ai/orchestration/README.md) | Accepted (Phase 4) |
| Model Capability Policy | [ai/models/README.md](ai/models/README.md) | Accepted (Phase 4) |
| MCP Policy & Opt-In Template | [ai/mcp/README.md](ai/mcp/README.md) | Policy Accepted (Phase 4); Disabled Local Template (Pending Phase 5 Acceptance) |
| AI Evaluation & Benchmarks | [ai/evaluation/README.md](ai/evaluation/README.md) | Corpora Accepted (Phase 4); Offline Scorer & E2E CLI (Pending Phase 5 Acceptance) |
| SDLC Workflows | [workflows/README.md](workflows/README.md) | Accepted (Phase 4 — `WF-001..007`) |
| Templates | [templates/README.md](templates/README.md) | Accepted (12 templates across Phases 1–4) |

## 5. Packaging, Sandbox References, Schemas & Tooling

| Area | Path | Implementation Status |
|---|---|---|
| Profiles | [profiles/README.md](profiles/README.md) | Accepted (Phase 4 — 8 profiles synced & CI-verified in Phase 5) |
| AI Tool Adapters | [adapters/README.md](adapters/README.md) | Accepted v2.0.0 (`agents-md`, `antigravity`, `claude`; stale cleanup hardened in Phase 5) |
| Executable Configs | [configs/README.md](configs/README.md) | Accepted Phase 3 (Java Checkstyle, Angular TS/ESLint, SQLFluff; Unity Deferred) |
| Host Sandbox Reference Templates | [configs/sandbox/README.md](configs/sandbox/README.md) | Implemented (Clean workspace stager, standard Devcontainer, opt-in `PreToolUse` hook; Host Container `NOT VERIFIED` locally; Pending Phase 5 Re-Audit) |
| JSON Schemas | [schemas/README.md](schemas/README.md) | 10 Draft 2020-12 schemas (Phase 1 + Phase 4 + `audit-record` & `approval-record` in Phase 5) |
| Automation, Runtime & Eval Tools | [tools/README.md](tools/README.md) | Implemented (`validate-repo`, `test-phase4-contracts`, `test-adapter-sync`, `test-runtime-guards`, `test-security-remediation`, `sync-standards`, `approval-store`, `verify-handoff`, `audit-logger`, `run-e2e-simulation`, `run-offline-eval`; Pending Phase 5 Re-Audit) |
