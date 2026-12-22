---
id: STD-SE-002
title: Code Review and Pull Request Standards
domain: software-engineering
layer: core
stacks:
  - all
status: active
version: 1.0.0
severity: must
extends: []
applies_to:
  - code-review
  - pull-requests
  - quality-gates
owner: standards-maintainers
last_reviewed: 2026-12-22
---

# STD-SE-002: Code Review and Pull Request Standards

## 1. Purpose & Context

Code reviews catch defects early, enforce architectural and security standards, and spread domain knowledge. In AI-assisted development, disciplined human review is essential to prevent subtle regressions, hallucinated assumptions, and unverified changes from reaching production.

## 2. Scope

- **Applies to:** Every Pull Request modifying application code, database migrations, infrastructure, or shared configuration.
- **Out of scope:** Emergency incident mitigation rollbacks (which still require post-incident review within 1 business day).

## 3. Rules

- **R1 (`MUST`):** Every PR MUST receive at least one qualified human approval from a non-author before merging, plus required `CODEOWNERS` approval for sensitive areas (security, schema migrations, shared contracts).
- **R2 (`MUST`):** Every PR description MUST state: what changed, why it changed, how it was verified (tests/manual steps), and any breaking or migration impact.
- **R3 (`MUST`):** Authors remain fully accountable for AI-generated or AI-assisted code. Authors MUST review, understand, and verify all AI-produced diffs before requesting review.
- **R4 (`MUST`):** All required CI checks (build, lint, unit/integration tests, security scans) MUST pass prior to merge. Bypassing failing checks without documented incident approval is prohibited.
- **R5 (`SHOULD`):** Keep PRs small and single-purpose (target under ~400 lines of non-generated production code). Split large refactors from behavioral changes.
- **R6 (`SHOULD`):** Classify review comments clearly by severity: `[blocking]` (violates a `MUST` rule, bug, security issue), `[suggestion]` (improvement), or `[nit]` (optional style preference). Cite Standard IDs (e.g., `STD-SEC-002 R3`) when applicable.
- **R7 (`SHOULD`):** Review PRs promptly (target initial feedback within 1 business day) to avoid blocking teammates and accumulating merge conflicts.

## 4. Examples

### Good

```text
[blocking] Violates STD-DB-002 (R2): Adding a NOT NULL column without a default
will lock and fail on existing rows. Split into nullable add -> backfill -> constraint.
```

### Bad

```text
Looks wrong, please rewrite. (violates R6 — vague, non-actionable, uncited)
```

## 5. Verification & Enforcement

- **Automated / CI:** GitHub branch protection requiring >= 1 approving review, `CODEOWNERS` review, and green status checks; `.github/PULL_REQUEST_TEMPLATE.md`.
- **Code Review / AI Check:** Use `templates/code-review-checklist.md`; verify every `[blocking]` comment is resolved before merge.

## 6. References

- Related Standards: `STD-SE-001`, `STD-TEST-001`, `STD-SEC-002`
- Templates: `templates/pr-template.md`, `templates/code-review-checklist.md`
