# Technology Stack Overlays (Tier 2 — Tech-Specific)

Technology-specific standards that extend and concretize Core Standards (`standards/core/`) for individual languages, frameworks, and database engines.

## Inheritance Rule

- Every stack document MUST set `layer: stack` and list the Core Standard IDs it refines in `extends: [STD-...]`.
- Stack documents MUST NOT copy-paste Core rules; only add technology-specific bindings, idioms, pitfalls, and executable tool configs.

## Supported Stacks

| Stack | Path | ID Prefix | Status |
|---|---|---|---|
| Java Spring Boot | `java-spring-boot/` | `STD-JAVA-*` | Active (Pending Phase 3 Acceptance) |
| Angular | `angular/` | `STD-ANG-*` | Active (Pending Phase 3 Acceptance) |
| PostgreSQL | `database/postgresql/` | `STD-PG-*` | Active (Pending Phase 3 Acceptance) |
| SQL Server | `database/sqlserver/` | `STD-MSSQL-*` | Active (Pending Phase 3 Acceptance) |
| Oracle Database | `database/oracle/` | `STD-ORA-*` | Active (Pending Phase 3 Acceptance) |
| MySQL / MariaDB | `database/mysql/` | `STD-MYSQL-*` | Active (Pending Phase 3 Acceptance) |
| Unity (C#) | `unity-csharp/` | `STD-UNITY-*` | Deferred / Reserved |

To onboard a new stack, copy `_template-stack/` and register its ID namespace in `governance/standard-id-registry.yaml`.
