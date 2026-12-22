---
id: WF-005
name: release-readiness
title: Release Readiness Workflow
status: active
version: 1.1.0
applies_to:
  - backend-service
  - frontend-app
  - database-schema
  - fullstack-app
orchestrator: AGT-001
agents_involved:
  - AGT-001
  - AGT-006
  - AGT-007
  - AGT-008
standards_referenced:
  - STD-SE-001
  - STD-SE-002
  - STD-SE-003
  - STD-ARCH-002
  - STD-DB-002
  - STD-API-002
  - STD-SEC-001
  - STD-SEC-002
  - STD-SEC-003
  - STD-TEST-001
  - STD-TEST-002
skills_referenced:
  - SKL-002
  - SKL-003
  - SKL-005
  - SKL-008
  - SKL-011
stages:
  - build-provenance-and-test-gate
  - security-privacy-and-supply-chain-gate
  - api-and-database-compatibility-gate
  - observability-and-rollback-readiness
  - human-go-no-go-and-deploy
hitl_gates:
  - Release Captain and Human Owner Go/No-Go approval before tagging or deploying
  - Security Owner approval for any active SLA exception or waiver (STD-SEC-002 R6)
  - Human execution of tag creation, production deployment, and rollback-by-digest
max_repair_attempts: 2
owner: standards-maintainers
---

# WF-005: Release Readiness Workflow

## 1. Purpose & Applicability

Pre-release verification workflow for production releases of backend services, frontend applications, and database schema bundles. Ensures build reproducibility, immutable artifact provenance (`STD-SE-003`), security & privacy readiness (`STD-SEC-001..003`), contract/schema compatibility, and human Go/No-Go sign-off before any tag or deployment occurs.

## 2. Stages, Agent Ownership & Handoff Contracts

Every stage transition MUST exchange validated `TaskEnvelope` and `ResultEnvelope` payloads conforming to [schemas/task-envelope.schema.json](../schemas/task-envelope.schema.json).

### Stage 1 — `build-provenance-and-test-gate`
- **Owner Agent:** `AGT-007` (`qa-tester`) | **Execution Mode:** Sequential
- **Inputs:** Release candidate `commit_sha`, CI pipeline run logs, SBOM/provenance digest (`STD-SE-003`).
- **Skills & Standards:** `SKL-005`; `STD-SE-003`, `STD-TEST-001`, `STD-TEST-002`.
- **Activities:** Verify immutable build artifact digest, lockfile integrity, and green CI across build, static analysis, unit/integration/contract tests, and critical E2E smoke tests with zero unexplained skipped tests. Record exact observed CI run IDs and exit statuses.
- **Expected Outputs & Exit Gate:** 100% verified green CI and reproducible artifact digest on the exact release candidate `commit_sha`.

### Stage 2 — `security-privacy-and-supply-chain-gate`
- **Owner Agent:** `AGT-006` (`security-reviewer`) | **Execution Mode:** Parallel with Stage 3 (strictly read-only)
- **Inputs:** Release candidate diff, dependency/SCA/SAST reports, SBOM/provenance attestations, runtime config checklist.
- **Skills & Standards:** `SKL-003`; `STD-SEC-001`, `STD-SEC-002`, `STD-SEC-003`, `STD-SE-003`.
- **Activities:** Verify zero leaked secrets (`STD-SEC-001`), zero unwaived Critical/High SAST/SCA vulnerabilities per SLA (`STD-SEC-002 R6`), PII redaction & audit logging readiness (`STD-SEC-003`), and verified runtime secret provisioning (never bundled in images).
- **Expected Outputs & Exit Gate:** Security & privacy gate green with zero `[blocking]` findings or unapproved SLA waivers.

### Stage 3 — `api-and-database-compatibility-gate`
- **Owner Agent:** `AGT-008` (`code-reviewer`) | **Execution Mode:** Parallel with Stage 2 (strictly read-only)
- **Inputs:** OpenAPI specs (previous release vs. candidate), pending database migrations.
- **Skills & Standards:** `SKL-002`, `SKL-008`; `STD-API-002`, `STD-DB-002`.
- **Activities:** Confirm OpenAPI breaking-change check (`oasdiff`) is clean within the major version (`STD-API-002 R5`), RFC 9745 `Deprecation` / RFC 8594 `Sunset` headers are present if retiring endpoints, and database migrations follow forward/backward-compatible Expand-and-Contract (`STD-DB-002 R2`).
- **Expected Outputs & Exit Gate:** Zero unannounced breaking contract or schema changes.

### Stage 4 — `observability-and-rollback-readiness`
- **Owner Agent:** `AGT-001` (`ai-orchestrator`) | **Execution Mode:** Sequential
- **Inputs:** Result Envelopes from Stages 1–3, operational dashboards/alerts checklist, previous known-good immutable artifact digest.
- **Skills & Standards:** `SKL-011`; `STD-ARCH-002`, `STD-SE-003`, `STD-SE-001`.
- **Activities:** Verify liveness/readiness probe separation (`STD-ARCH-002`), dashboards/alerts, tested rollback-by-digest or forward-fix procedure (`STD-SE-003`), and draft release notes / `CHANGELOG.md` entry strictly from verified commits.
- **Expected Outputs & Exit Gate:** Complete Release Readiness Packet with `result_status: "NEEDS_HUMAN_APPROVAL"`.

### Stage 5 — `human-go-no-go-and-deploy`
- **Owner:** Human Release Captain & Required Owners (NO autonomous tagging or production deployment) | **Execution Mode:** Human-in-the-Loop Gate
- **Inputs:** Release Readiness Packet and Stage 1–4 evidence.
- **Activities:** Human Release Captain approves Go/No-Go, creates release tag, deploys progressively (canary/rolling), monitors golden signals (latency, error rate, saturation) across the bake window, and verifies critical smoke flows (or executes rollback-by-digest on regression).
- **Expected Outputs & Exit Gate:** Healthy production telemetry across bake window; human marks release complete.

## 3. Mandatory Human-in-the-Loop (HITL) Gates

1. Security Owner sign-off for any active vulnerability waiver or temporary SLA exception (`STD-SEC-002 R6`).
2. Release Captain Go/No-Go approval prior to Git tag creation or production deployment.
3. Human execution of `git tag`, `git push`, production deployment, and any rollback action.
