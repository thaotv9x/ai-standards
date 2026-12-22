# Changelog

All notable changes to `AI-Standards` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this repository adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html) as defined in [governance/versioning-policy.md](governance/versioning-policy.md).

## [Unreleased]

## [1.0.0] - 2026-12-22

### Added
- **Phase 1 — Foundation & Governance:**
  - Repository architecture, root navigation (`README.md`, `INDEX.md`), GitHub `CODEOWNERS`, and PR template.
  - Governance framework: versioning policy, contribution & approval workflow, authoring guide, Standard ID registry, RFC index, and `ADR-0001`.
  - JSON Schemas for standards frontmatter, AI skills, project profiles, and consumer project manifests.
  - Foundational templates for standard documents, RFCs, and ADRs.
  - Modular directory scaffolding for core standards, technology stacks (Java Spring Boot, Angular, PostgreSQL, SQL Server, Oracle, MySQL/MariaDB; Unity C# reserved/deferred), AI enablement, workflows, profiles, adapters (`agents-md`, `antigravity`, `claude`), executable configs, and automation tools.
- **Phase 2 — Core Standards & Templates:**
  - 14 language-agnostic Core Standards across all 7 domains (`STD-SE-001..002`, `STD-ARCH-001..002`, `STD-CODE-001..002`, `STD-DB-001..002`, `STD-API-001..002`, `STD-SEC-001..002`, `STD-TEST-001..002`), registered in `governance/standard-id-registry.yaml` and indexed in `INDEX.md`.
  - Complete reusable template suite under `templates/` (`tech-spec-template.md`, `pr-template.md`, `code-review-checklist.md`, `test-plan-template.md`, `templates/README.md`).
- **Phase 3 — Technology Stacks, Profiles & Executable Configs (Unity Deferred):**
  - 8 technology stack overlays extending Core Standards: Java Spring Boot (`STD-JAVA-001..002`), Angular (`STD-ANG-001..002`), PostgreSQL (`STD-PG-001`), SQL Server (`STD-MSSQL-001`), Oracle (`STD-ORA-001`), and MySQL/MariaDB (`STD-MYSQL-001`).
  - 4 composable project profiles under `profiles/` (`java-spring-boot-service.yaml`, `angular-web-app.yaml`, `database-schema-repo.yaml`, `fullstack-java-angular.yaml`).
  - Executable standard configs under `configs/` (`java/checkstyle.xml`, `angular/tsconfig.strict.json`, `angular/eslint.config.mjs`, `database/.sqlfluff`).
- **Phase 4 — SDLC Workflows & Model-Agnostic AI Enablement:**
  - Model-agnostic AI Operating Principles (`ai/principles/ai-operating-principles.md`).
  - 5 stage-gated SDLC workflows (`WF-001..005`: feature delivery, bugfix & RCA, architecture review, database migration, release readiness).
  - 8 model-agnostic AI Skills (`SKL-001..005` Core + `SKL-006..008` Stack for Java Spring Boot, Angular, and Database Migrations), wired into all 4 project profiles and registered in `governance/standard-id-registry.yaml`.
- **Phase 5 — Validation Tooling, AI Tool Adapters, Sync CLI & GitHub Actions CI:**
  - Zero-dependency Node.js repository validator (`tools/validate/validate-repo.mjs`) and shared YAML/frontmatter utility (`tools/lib/yaml-lite.mjs`).
  - 3 thin AI tool adapters under `adapters/` (`agents-md`, `antigravity`, `claude`).
  - Profile-based Sync & Drift-Check CLI (`tools/sync/sync-standards.mjs`) with `--dry-run` and `--check` modes, plus `templates/ai-standards-manifest-template.yaml`.
  - GitHub Actions CI pipeline (`.github/workflows/validate-standards.yml`) running full repo validation, multi-profile sync smoke tests, and Conventional Commit PR title enforcement.
- **Phase 6 — Pilot Onboarding & `v1.0.0` Release Readiness:**
  - Consumer Onboarding & Pilot Guide (`docs/onboarding-and-pilot-guide.md`).
  - Reusable Consumer CI Drift-Check workflow template (`templates/consumer-ci-drift-check.yml`).
