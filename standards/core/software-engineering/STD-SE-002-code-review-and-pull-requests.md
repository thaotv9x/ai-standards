---
id: STD-SE-002
title: Code Review and Pull Request Standards
domain: software-engineering
layer: core
stacks:
  - all
status: active
version: 1.1.0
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

Disciplined code reviews catch defects early, enforce architectural and security standards, and spread domain knowledge. In AI-assisted software delivery, accountable human review prevents subtle regressions, unverified assumptions, and insecure diffs from reaching production.

## 2. Scope

- **Applies to:** Every Pull Request modifying application code, database migrations, build/CI configuration, or shared documentation/contracts.
- **Out of scope:** Emergency production incident rollbacks (which still require a recorded post-incident review within 1 business day).

## 3. Rules

- **R1 (`MUST`):** Every PR MUST receive at least one approving review from an authorized non-author repository maintainer/engineer (write access or designated reviewer) prior to merge, plus required domain-owner (`CODEOWNERS`) approval for sensitive areas (security, schema migrations, shared contracts).
- **R2 (`MUST`):** Every PR description MUST state: what changed, why it changed, how it was verified (automated commands and/or manual steps), and any breaking or migration impact.
- **R3 (`MUST`):** Authors remain fully accountable for AI-generated or AI-assisted code. Authors MUST read, understand, and verify all AI-produced diffs before requesting human review.
- **R4 (`MUST`):** All required automated quality gates (build, lint, unit/integration tests, security scans) MUST pass before merge. Bypassing a failing check is prohibited unless an emergency incident waiver is recorded on the PR with an incident ticket link, approving engineering lead, and a follow-up remediation issue due within 1 business day.
- **R5 (`SHOULD`):** Keep PRs small and single-purpose (target <= 400 lines of non-generated production code). Separate mechanical refactors from behavioral changes.
- **R6 (`SHOULD`):** Classify review comments by severity: `[blocking]` (violates a `MUST` rule, defect, or security risk), `[suggestion]` (`SHOULD` improvement), or `[nit]` (optional clarity preference), citing Standard IDs (e.g., `STD-SEC-002 R1`).
- **R7 (`SHOULD`):** Provide initial review feedback within 1 business day to avoid blocking teammates and accumulating merge conflicts.

## 4. Examples

### Good

```text
[blocking] Violates STD-DB-002 (R2): Adding a NOT NULL column without a default
will lock and fail on existing rows. Split into nullable add -> batched backfill -> constraint.
```

### Bad

```text
Looks wrong, please rewrite. # Violates R6 (vague, non-actionable, uncited)
```

## 5. Verification & Enforcement

- **Automated / CI:** Branch protection requiring >= 1 non-author approving review, domain owner review where configured, PR template completeness, and green required CI checks.
- **Code Review / AI Check:** Apply [templates/code-review-checklist.md](../../../templates/code-review-checklist.md); confirm every `[blocking]` thread is resolved before merge.
- **Acceptance Criteria:**
  - **PASS:** >= 1 qualified non-author approval (plus domain owner where required) exists (R1); PR description states what/why/verification/impact (R2); author verified all AI-assisted diffs (R3); all required CI checks are green or covered by a documented emergency incident waiver (R4).
  - **FAIL:** Self-merged PR without non-author approval, empty/unverified PR description, unresolved `[blocking]` comment, or undocumented bypass of failing CI gates.

## 6. References

- Related Standards: [STD-SE-001](STD-SE-001-git-branching-and-commits.md), [STD-SE-003](STD-SE-003-ci-cd-and-build-reproducibility.md), [STD-TEST-001](../testing/STD-TEST-001-test-strategy-and-pyramid.md), [STD-SEC-002](../security/STD-SEC-002-input-validation-authn-authz-and-owasp.md)
- Templates: [templates/pr-template.md](../../../templates/pr-template.md), [templates/code-review-checklist.md](../../../templates/code-review-checklist.md)
