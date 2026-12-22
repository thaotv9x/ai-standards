# Technology Stack Overlays (Tier 2 — Tech-Specific)

Technology-specific standards that extend and concretize Core Standards (`standards/core/`) for individual languages, frameworks, and database engines.

- **Centralized Version Policy (verified `2026-12-22`):** [VERSION-POLICY.md](VERSION-POLICY.md)

## Inheritance Rule

- Every stack document MUST set `layer: stack`, list only Core Standard IDs whose requirements are actually inherited/adapted in `extends: [STD-...]`, and link every extended Core Standard in Section 6 References.
- Stack documents MUST NOT copy-paste Core rules; only add technology-specific bindings, idioms, version-sensitive pitfalls, verification criteria, and executable tool configs.

## Supported Stacks

| Stack | Path | Standards | Status |
|---|---|---|---|
| Java Spring Boot | `java-spring-boot/` | `STD-JAVA-001`..`004` (4 standards) | Implemented (Pending Phase 3 Acceptance) |
| Angular | `angular/` | `STD-ANG-001`..`003` (3 standards) | Implemented (Pending Phase 3 Acceptance) |
| PostgreSQL | `database/postgresql/` | `STD-PG-001`..`002` (2 standards) | Implemented (Pending Phase 3 Acceptance) |
| MySQL / MariaDB | `database/mysql/` | `STD-MYSQL-001`..`002` (2 standards) | Implemented (Pending Phase 3 Acceptance) |
| SQL Server | `database/sqlserver/` | `STD-MSSQL-001`..`002` (2 standards) | Implemented (Pending Phase 3 Acceptance) |
| Oracle Database | `database/oracle/` | `STD-ORA-001`..`002` (2 standards) | Implemented (Pending Phase 3 Acceptance) |
| Unity (C#) | `unity-csharp/` | `STD-UNITY-*` | Deferred / Reserved |

To onboard a new stack, copy [_template-stack/README.md](_template-stack/README.md) and register its ID namespace in [governance/standard-id-registry.yaml](../../governance/standard-id-registry.yaml).
