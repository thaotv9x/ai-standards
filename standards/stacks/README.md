# Technology Stack Overlays (Tier 2 — Tech-Specific)

Technology-specific standards that extend and concretize Core Standards (`standards/core/`) for individual languages, frameworks, and database engines.

## Inheritance Rule

- Every stack document MUST set `layer: stack` and list the Core Standard IDs it refines in `extends: [STD-...]`.
- Stack documents MUST NOT copy-paste Core rules; only add technology-specific bindings, idioms, pitfalls, and executable tool configs.

## Supported Stacks

| Stack | Path | ID Prefix |
|---|---|---|
| Java Spring Boot | `java-spring-boot/` | `STD-JAVA-*` |
| Angular | `angular/` | `STD-ANG-*` |
| PostgreSQL | `database/postgresql/` | `STD-PG-*` |
| SQL Server | `database/sqlserver/` | `STD-MSSQL-*` |
| Oracle Database | `database/oracle/` | `STD-ORA-*` |
| MySQL / MariaDB | `database/mysql/` | `STD-MYSQL-*` |
| Unity (C#) | `unity-csharp/` | `STD-UNITY-*` |

To onboard a new stack, copy `_template-stack/` and register its ID namespace in `governance/standard-id-registry.yaml`.
