# Project Profiles

Profiles compose specific subsets of Core Standards, Stack Overlays, AI Skills, Workflows, Templates, and Executable Configs for each project type so consumer repositories never pull unrelated stack rules.

Every profile file (`profiles/*.yaml`) MUST conform to `schemas/profile.schema.json`.

## Primary Project Profiles

| Profile | File | Target Stacks |
|---|---|---|
| `java-spring-boot-service` | [java-spring-boot-service.yaml](java-spring-boot-service.yaml) | Java Spring Boot (`STD-JAVA-001..004`) + PostgreSQL (`STD-PG-001..002`) *(swap DB via `include_extras`/`exclude`)* |
| `angular-web-app` | [angular-web-app.yaml](angular-web-app.yaml) | Angular 21/22 + Strict TypeScript (`STD-ANG-001..003`) |
| `database-schema-repo` | [database-schema-repo.yaml](database-schema-repo.yaml) | Backward-compatible multi-engine bundle (PostgreSQL, MySQL/MariaDB, SQL Server, Oracle) |
| `fullstack-java-angular` | [fullstack-java-angular.yaml](fullstack-java-angular.yaml) | Java Spring Boot + Angular + PostgreSQL |

## Engine-Specific Database Profiles (Recommended for Single-Engine DB Repos)

| Profile | File | Target Engine & SQLFluff Dialect |
|---|---|---|
| `database-postgresql` | [database-postgresql.yaml](database-postgresql.yaml) | PostgreSQL (`STD-PG-001..002`, `postgres.sqlfluff`) |
| `database-mysql` | [database-mysql.yaml](database-mysql.yaml) | MySQL / MariaDB (`STD-MYSQL-001..002`, `mysql.sqlfluff`) |
| `database-sqlserver` | [database-sqlserver.yaml](database-sqlserver.yaml) | Microsoft SQL Server (`STD-MSSQL-001..002`, `tsql.sqlfluff`) |
| `database-oracle` | [database-oracle.yaml](database-oracle.yaml) | Oracle Database (`STD-ORA-001..002`, `oracle.sqlfluff`) |

> **Note:** Unity (`unity-csharp`) is intentionally deferred and excluded from Phase 3 profiles.
