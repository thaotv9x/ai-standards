# WF-005: Release Readiness Workflow

- **ID:** `WF-005`
- **Status:** Active
- **Version:** `1.0.0`
- **Applies To:** Production releases of backend services, frontend apps, and database schema bundles.
- **Key Standards:** `STD-SE-001`, `STD-ARCH-002`, `STD-DB-002`, `STD-API-002`, `STD-SEC-001`, `STD-SEC-002`, `STD-TEST-001`, `STD-TEST-002`
- **Key Skills:** `SKL-003` (security-audit), `SKL-002` (api-contract-review)

## Stages & Quality Gates

### Stage 1 — Build & Test Gate Verification
- **Activities:** Confirm release candidate commit passes all CI pipelines: build, static analysis/linters, unit/integration/contract tests, and critical E2E smoke tests with zero unexplained skipped tests (`STD-TEST-001`).
- **Exit Gate:** 100% green CI on the exact release artifact/tag.

### Stage 2 — Security & Supply-Chain Verification
- **Activities:** Verify zero leaked secrets (`STD-SEC-001`), zero unwaived Critical/High SAST/SCA vulnerabilities (`STD-SEC-002 R5`), and confirm environment-specific runtime secrets/configs are provisioned.
- **Exit Gate:** Security gate green.

### Stage 3 — API & Database Compatibility Verification
- **Activities:** Confirm OpenAPI breaking-change check (`oasdiff`) is clean within the major version (`STD-API-002 R5`), deprecation/sunset headers are set if retiring endpoints, and database migrations are forward/backward-compatible (`STD-DB-002 R2`).
- **Exit Gate:** Zero unannounced breaking contract or schema changes.

### Stage 4 — Observability & Rollback Readiness
- **Activities:** Confirm liveness/readiness probes, dashboards, structured logs, alerts (`STD-ARCH-002`), and a tested rollback or forward-fix procedure are ready. Update `CHANGELOG.md` / release notes.
- **Exit Gate:** Release captain + required owners approve Go/No-Go.

### Stage 5 — Deploy & Post-Release Smoke Check
- **Activities:** Deploy progressively (canary/rolling), monitor golden signals (latency, error rate, saturation) during bake window, and verify critical user flows.
- **Exit Gate:** Healthy metrics across bake window; release marked complete.
