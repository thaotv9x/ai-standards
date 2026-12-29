---
id: WF-001
name: feature-delivery
title: Feature Delivery Workflow
status: active
version: 1.1.0
applies_to:
  - backend-service
  - frontend-app
  - fullstack-app
orchestrator: AGT-001
agents_involved:
  - AGT-001
  - AGT-002
  - AGT-003
  - AGT-004
  - AGT-005
  - AGT-006
  - AGT-007
  - AGT-008
standards_referenced:
  - STD-SE-001
  - STD-SE-002
  - STD-SE-003
  - STD-ARCH-001
  - STD-ARCH-002
  - STD-CODE-001
  - STD-CODE-002
  - STD-API-001
  - STD-API-002
  - STD-DB-001
  - STD-DB-002
  - STD-SEC-001
  - STD-SEC-002
  - STD-SEC-003
  - STD-TEST-001
  - STD-TEST-002
skills_referenced:
  - SKL-001
  - SKL-002
  - SKL-003
  - SKL-004
  - SKL-005
  - SKL-006
  - SKL-007
  - SKL-008
  - SKL-009
  - SKL-011
stages:
  - clarify-and-specify
  - plan-and-branch
  - implement-incrementally
  - test-and-verify
  - review-and-pull-request
hitl_gates:
  - Technical Specification and ADR sign-off before code implementation
  - External dependency additions or AuthN/RBAC changes
  - Production-impacting database migrations (via WF-004)
  - Final Pull Request approval and merge into main
max_repair_attempts: 2
owner: standards-maintainers
---

# WF-001: Feature Delivery Workflow

## 1. Purpose & Applicability

End-to-end human + AI workflow for delivering new features and non-trivial enhancements across backend, frontend, and fullstack repositories. Coordinated by [AGT-001 (ai-orchestrator)](../ai/agents/AGT-001-ai-orchestrator.md) under [execution-and-handoff-model.md](../ai/orchestration/execution-and-handoff-model.md).

## 2. Stages, Agent Ownership & Handoff Contracts

Every stage transition MUST exchange validated `TaskEnvelope` and `ResultEnvelope` payloads conforming to [schemas/task-envelope.schema.json](../schemas/task-envelope.schema.json).

### Stage 1 — `clarify-and-specify`
- **Owner Agents:** `AGT-002` (`solution-architect`) + `AGT-007` (`qa-tester`) | **Execution Mode:** Sequential (`AGT-002` Spec -> `AGT-007` Feature Test Cases; after [WF-006](requirement-intake.md) if raw requirements need intake)
- **Inputs:** Product requirement brief, existing domain/API context, `.ai-standards-local/overrides.md`.
- **Skills & Standards:** `SKL-009`, `SKL-004`, `SKL-002`, `SKL-005`, `SKL-011`; `STD-ARCH-001`, `STD-ARCH-002`, `STD-API-001`, `STD-API-002`, `STD-SEC-002`, `STD-SEC-003`, `STD-TEST-001`, `STD-TEST-002`.
- **Activities:** `AGT-002` clarifies edge cases and non-goals, authors Technical Specification ([templates/tech-spec-template.md](../templates/tech-spec-template.md)), OpenAPI contract updates, and `proposed` ADR(s) if architectural boundaries change. `AGT-007` immediately derives the feature-scoped Test Cases specification (`docs/testing/<feature>-test-cases.md` using [templates/test-cases-template.md](../templates/test-cases-template.md)) with 100% `AC-ID` ↔ `TC-ID` traceability covering all 7 field-level validation & edge-case categories (required, optional-format, date/time, boundary, numeric, enum/FK, state/concurrency/pagination) plus security/PII cases.
- **Expected Outputs & Exit Gate:** Unambiguous Tech Spec, data/PII classification, verifiable PASS/FAIL acceptance criteria, and complete feature Test Cases (`docs/testing/<feature>-test-cases.md`) signed off together by Human Owner (`NEEDS_HUMAN_APPROVAL` gate).

### Stage 2 — `plan-and-branch`
- **Owner Agent:** `AGT-001` (`ai-orchestrator`) | **Execution Mode:** Sequential
- **Inputs:** Human-approved Technical Specification and acceptance criteria.
- **Skills & Standards:** `STD-SE-001`, `STD-SE-002`, `STD-ARCH-001`.
- **Activities:** Decompose work into small vertical increments; verify branch naming per `STD-SE-001 R2`; prepare disjoint `allowed_write_paths` Task Envelopes for `AGT-003` (Backend), `AGT-004` (Frontend), and `AGT-005` (Database via [WF-004](database-migration.md) if DDL is required).
- **Expected Outputs & Exit Gate:** Validated Task Envelopes pinned to base `commit_sha` with zero overlapping write paths.

### Stage 3 — `implement-incrementally`
- **Owner Agents:** `AGT-003` (`backend-developer`), `AGT-004` (`frontend-developer`), `AGT-005` (`database-engineer`) | **Execution Mode:** Parallel (when write scopes are strictly disjoint) or Sequential (contract-first: DB/API -> Backend -> Frontend)
- **Inputs:** Approved Task Envelopes, frozen API/DB contracts, Core & Stack Standards.
- **Skills & Standards:** `SKL-006`, `SKL-007`, `SKL-008`, `SKL-011`; `STD-CODE-001`, `STD-CODE-002`, `STD-SEC-001`, `STD-SEC-002`, `STD-SEC-003`, `STD-SE-003`.
- **Activities:** Implement changes strictly within `allowed_write_paths`, run local build/linter/unit checks, and return real command outputs in `verification_evidence`.
- **Expected Outputs & Exit Gate:** Clean build and zero linter errors confirmed by verbatim command output; max 2 automated repair attempts before `BLOCKED` escalation.

### Stage 4 — `test-and-verify`
- **Owner Agent:** `AGT-007` (`qa-tester`) | **Execution Mode:** Sequential
- **Inputs:** Implemented diff `commit_sha`, approved feature Test Cases (`docs/testing/<feature>-test-cases.md`), acceptance criteria, test-only `allowed_write_paths`.
- **Skills & Standards:** `SKL-005`; `STD-TEST-001`, `STD-TEST-002`, `STD-API-002`, `STD-SEC-002`, `STD-SEC-003`.
- **Activities:** Automate and execute deterministic unit, real HTTP API integration (Testcontainers/ephemeral DB), contract, field-validation, auth-denial, and PII/audit tests mapped 1:1 to every approved `TC-ID` in `docs/testing/<feature>-test-cases.md` strictly in test paths (never editing production code). For UI-facing features, start the local app (FE+BE) and run real Browser E2E tests (Playwright/Cypress or headless browser) verifying critical user journeys and inline form-validation errors, capturing screenshots into `docs/testing/evidence/<feature>/<TC-ID>.png`. Record per-`TC-ID` actual results and observed evidence (commands, exit codes, report/log/screenshot paths) in Section 6 of `docs/testing/<feature>-test-cases.md` and attach verbatim command outputs in `verification_evidence`.
- **Expected Outputs & Exit Gate:** 100% of approved `TC-ID`s automated, passing on real API/DB (and real Browser E2E with screenshot evidence for UI features), and documented in Section 6 with zero unexplained skipped tests; any production bug returns `FAILED` to `AGT-001` for builder remediation (<= 2 attempts).

### Stage 5 — `review-and-pull-request`
- **Owner Agents:** `AGT-008` (`code-reviewer`) + `AGT-006` (`security-reviewer`) via [WF-007](pr-review-and-security-gate.md), aggregated by `AGT-001` | **Execution Mode:** Parallel read-only review
- **Inputs:** Verified diff at exact `commit_sha`, `ResultEnvelope` evidence from Stages 3–4.
- **Skills & Standards:** `SKL-001`, `SKL-002`, `SKL-003`, `SKL-006`/`007`/`008`, `SKL-011`; `STD-SE-001`, `STD-SE-002`.
- **Activities:** Run parallel read-only code and security gates (`WF-007`), resolve all `[blocking]` findings (<= 2 cycles), and draft PR summary using [templates/pr-template.md](../templates/pr-template.md) with Conventional Commit title.
- **Expected Outputs & Exit Gate:** Zero `[blocking]` code/security findings, green CI, and explicit Human Owner + `CODEOWNERS` approval before merge to `main`.

## 3. Mandatory Human-in-the-Loop (HITL) Gates

1. Technical Specification, OpenAPI breaking changes, and `proposed` ADR acceptance (end of Stage 1).
2. Any new external dependency, security waiver, `DomSanitizer` allowlist addition, or AuthN/RBAC change (Stage 3).
3. Any production-impacting DDL or breaking database migration (`WF-004`).
4. Final Pull Request approval, `git push`, and merge into `main` (Stage 5).
