# Project Profiles

Profiles compose specific subsets of Core Standards, Stack Overlays, Canonical AI Agents, AI Skills, Workflows, Templates, and Executable Configs for each project type so consumer repositories never pull unrelated stack rules or irrelevant agents.

Every profile file (`profiles/*.yaml`) MUST conform to [schemas/profile.schema.json](../schemas/profile.schema.json).

## Primary Project Profiles

| Profile | File | Target Stacks | Synced Agents |
|---|---|---|---|
| `java-spring-boot-service` | [java-spring-boot-service.yaml](java-spring-boot-service.yaml) | Java Spring Boot (`STD-JAVA-001..004`) + PostgreSQL (`STD-PG-001..002`) | `AGT-001`, `AGT-002`, `AGT-003`, `AGT-005`, `AGT-006`, `AGT-007`, `AGT-008` |
| `angular-web-app` | [angular-web-app.yaml](angular-web-app.yaml) | Angular 21/22 + Strict TypeScript (`STD-ANG-001..003`) | `AGT-001`, `AGT-002`, `AGT-004`, `AGT-006`, `AGT-007`, `AGT-008` |
| `database-schema-repo` | [database-schema-repo.yaml](database-schema-repo.yaml) | Multi-engine DB bundle (PostgreSQL, MySQL/MariaDB, SQL Server, Oracle) | `AGT-001`, `AGT-005`, `AGT-006`, `AGT-007`, `AGT-008` |
| `fullstack-java-angular` | [fullstack-java-angular.yaml](fullstack-java-angular.yaml) | Java Spring Boot + Angular + PostgreSQL | `AGT-001`..`AGT-008` (all 8) |

## Engine-Specific Database Profiles (Recommended for Single-Engine DB Repos)

| Profile | File | Target Engine & SQLFluff Dialect | Synced Agents |
|---|---|---|---|
| `database-postgresql` | [database-postgresql.yaml](database-postgresql.yaml) | PostgreSQL (`STD-PG-001..002`, `postgres.sqlfluff`) | `AGT-001`, `AGT-005`, `AGT-006`, `AGT-007`, `AGT-008` |
| `database-mysql` | [database-mysql.yaml](database-mysql.yaml) | MySQL / MariaDB (`STD-MYSQL-001..002`, `mysql.sqlfluff`) | `AGT-001`, `AGT-005`, `AGT-006`, `AGT-007`, `AGT-008` |
| `database-sqlserver` | [database-sqlserver.yaml](database-sqlserver.yaml) | Microsoft SQL Server (`STD-MSSQL-001..002`, `tsql.sqlfluff`) | `AGT-001`, `AGT-005`, `AGT-006`, `AGT-007`, `AGT-008` |
| `database-oracle` | [database-oracle.yaml](database-oracle.yaml) | Oracle Database (`STD-ORA-001..002`, `oracle.sqlfluff`) | `AGT-001`, `AGT-005`, `AGT-006`, `AGT-007`, `AGT-008` |

> **Note:** Unity (`unity-csharp`) remains intentionally deferred and excluded from active profiles.
