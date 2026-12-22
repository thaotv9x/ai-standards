---
id: STD-SE-001
title: Git Branching and Commit Conventions
domain: software-engineering
layer: core
stacks:
  - all
status: active
version: 1.1.0
severity: must
extends: []
applies_to:
  - git
  - version-control
  - workflow
owner: standards-maintainers
last_reviewed: 2026-12-22
---

# STD-SE-001: Git Branching and Commit Conventions

## 1. Purpose & Context

Consistent branching and commit conventions keep repository history auditable, enable automated changelog generation and semantic releases, and reduce integration conflicts across human engineers and AI-assisted workflows.

## 2. Scope

- **Applies to:** All Git repositories across backend services, frontend applications, database repositories, shared libraries, and platform tooling.
- **Out of scope:** Release deployment topology and environment promotion workflows (covered separately by project release procedures).

## 3. Rules

- **R1 (`MUST`):** Protect the default branch (`main`). Direct commits and force-pushes to `main` MUST be disabled; all changes MUST enter via reviewed Pull Requests.
- **R2 (`MUST`):** Use short-lived branches with descriptive prefixes (`feat/`, `fix/`, `refactor/`, `docs/`, `chore/`, `test/`, `hotfix/`, `rfc/`) and lowercase `kebab-case` names aligned with [governance/contribution-and-approval.md](../../../governance/contribution-and-approval.md):
  - When a project uses an issue tracker for tracked work, branch names `SHOULD` include the ticket ID (`feat/PROJ-142-order-idempotency`).
  - Ticket IDs are NOT required for untracked documentation, maintenance, governance, or operational branches (`docs/clarify-onboarding`, `fix/phase-1-acceptance`, `chore/update-gitignore`).
- **R3 (`MUST`):** Format commit messages and squash-merge PR titles following the **Conventional Commits 1.0.0** syntax (`<type>(<optional-scope>)[!]: <concise imperative description>`). While the official Conventional Commits specification defines `feat` and `fix` and allows projects to select additional types, **this organization's approved type policy** is:
  - Approved types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `revert`.
  - Database changes MUST use `db` as a **scope** (e.g., `feat(db): add order currency column`, `fix(db): index foreign key`) rather than a commit type.
  - Breaking changes MUST use `!` after type/scope and/or a `BREAKING CHANGE:` footer.
- **R4 (`MUST NOT`):** Commit secrets, credentials ([STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md)), local IDE state, build outputs, or unapproved binary files **larger than 5 MB** directly into Git history. Binary assets exceeding 5 MB MUST use Git LFS (or an external artifact store) with documented maintainer approval.
- **R5 (`SHOULD`):** Keep commits atomic—each commit represents one cohesive logical change that builds and passes automated checks cleanly.
- **R6 (`SHOULD`):** Prefer squash-merge for feature branches into `main` to maintain a clean, bisectable history (use explicit merge commits only when preserving phase/release branch lineage is required); delete merged branches promptly.

## 4. Examples

### Good

```text
Branch (tracked feature):     feat/ORD-208-idempotency-key
Branch (untracked docs/fix):  docs/update-api-examples
Commit (application):         feat(orders): enforce idempotency key on order creation
Commit (database migration):  feat(db): add nullable currency_code column to customer_orders
```

### Bad

```text
Branch: dev-temp-2                          # Violates R2 (no standard prefix or clear slug)
Commit: db: alter orders table              # Violates R3 ('db' is a scope, not an approved type)
Commit: fix stuff and update files          # Violates R3 & R5 (non-conventional, non-atomic)
```

## 5. Verification & Enforcement

- **Automated / CI:** Branch protection rules on `main`; PR title / commitlint check validating the approved type list; pre-commit and CI secret scanning; CI file-size check rejecting unapproved non-LFS binaries > 5 MB.
- **Code Review / AI Check:** Verify PR title adheres to the approved Conventional Commit policy, branch scope is focused, and no generated/local/oversized binary files are staged.
- **Acceptance Criteria:**
  - **PASS:** `main` is branch-protected (R1); branch uses an approved prefix and `kebab-case` slug (R2); PR title and commits match `<approved-type>(<optional-scope>)[!]: <description>` (R3); zero secrets, local IDE files, or unapproved > 5 MB binaries are committed (R4).
  - **FAIL:** Direct commit/force-push to `main`, non-approved commit type (e.g., `db:`), vague non-conventional commit title, or committed secret/unapproved > 5 MB binary.

## 6. References

- Related Standards: [STD-SE-002](STD-SE-002-code-review-and-pull-requests.md), [STD-SE-003](STD-SE-003-ci-cd-and-build-reproducibility.md), [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md)
- Governance & Templates: [governance/contribution-and-approval.md](../../../governance/contribution-and-approval.md), [templates/pr-template.md](../../../templates/pr-template.md)
- External: [Conventional Commits 1.0.0](https://www.conventionalcommits.org/)
