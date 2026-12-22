# Project Profiles

Profiles compose specific subsets of Core Standards, Stack Overlays, AI Skills, Workflows, Templates, and Executable Configs for each project type so consumer repositories never pull unrelated stack rules.

Every profile file (`profiles/*.yaml`) MUST conform to `schemas/profile.schema.json`.

## Active Profiles

| Profile | File | Target Stacks |
|---|---|---|
| `java-spring-boot-service` | [java-spring-boot-service.yaml](java-spring-boot-service.yaml) | Java Spring Boot + PostgreSQL *(extensible to SQL Server/Oracle/MySQL via `include_extras`)* |
| `angular-web-app` | [angular-web-app.yaml](angular-web-app.yaml) | Angular + Strict TypeScript |
| `database-schema-repo` | [database-schema-repo.yaml](database-schema-repo.yaml) | PostgreSQL, SQL Server, Oracle, MySQL/MariaDB |
| `fullstack-java-angular` | [fullstack-java-angular.yaml](fullstack-java-angular.yaml) | Java Spring Boot + Angular + PostgreSQL |

> **Note:** Unity (`unity-csharp`) is intentionally deferred and excluded from Phase 3 profiles.
