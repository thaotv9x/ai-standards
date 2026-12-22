---
id: STD-SE-001
title: Git Branching and Commit Conventions
domain: software-engineering
layer: core
stacks:
  - all
status: active
version: 1.0.0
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

Consistent branching and commit practices keep repository history auditable, enable automated changelog generation and semantic releases, and reduce merge conflicts across teams and AI-assisted workflows.

## 2. Scope

- **Applies to:** All Git repositories across backend, frontend, database, and game/client projects.
- **Out of scope:** Release deployment topology and environment promotion pipelines (governed per project).

## 3. Rules

- **R1 (`MUST`):** Protect the default branch (`main`). Direct commits and force-pushes to `main` MUST be disabled; all changes MUST enter via reviewed Pull Requests.
- **R2 (`MUST`):** Use short-lived branches with descriptive prefixes: `feat/`, `fix/`, `refactor/`, `docs/`, `chore/`, `test/`, or `hotfix/` followed by a ticket/issue reference and kebab-case summary (e.g., `feat/PROJ-142-order-idempotency`).
- **R3 (`MUST`):** Format commit messages and squash-merge PR titles according to **Conventional Commits**: `<type>(<optional-scope>)[!]: <concise imperative description>`.
  - Allowed types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `revert`.
  - Breaking changes MUST use `!` after type/scope and/or a `BREAKING CHANGE:` footer.
- **R4 (`MUST NOT`):** Commit secrets, credentials, local IDE state, build artifacts, or large unapproved binary blobs into Git history.
- **R5 (`SHOULD`):** Keep commits atomic—each commit represents one logical change that builds and passes tests cleanly.
- **R6 (`SHOULD`):** Prefer squash-merge for feature branches into `main` to preserve a linear, bisectable history; delete merged branches promptly.

## 4. Examples

### Good

```text
Branch: feat/ORD-208-idempotency-key
Commit: feat(orders): enforce idempotency key on order creation

Add request deduplication guard and unit tests for duplicate payloads.
Refs: ORD-208
```

### Bad

```text
Branch: dev-temp-2
Commit: fix stuff and update files (violates R2, R3, R5)
```

## 5. Verification & Enforcement

- **Automated / CI:** Branch protection rules on `main`; commitlint / PR title check in GitHub Actions; secret scanning pre-commit and CI hooks.
- **Code Review / AI Check:** Verify PR title follows Conventional Commits, branch scope is focused, and no generated/local files are staged.

## 6. References

- Related Standards: `STD-SE-002`, `STD-SEC-001`
- External: [Conventional Commits 1.0.0](https://www.conventionalcommits.org/)
