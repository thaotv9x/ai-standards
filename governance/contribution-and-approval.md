# Contribution and Approval Workflow

This document defines how changes to `AI-Standards` are proposed, reviewed, validated, and approved.

## 1. Change Tiers and Approval Matrix

> **Temporary Configuration Exception (`CODEOWNERS`):** Until the target GitHub organization and real team handles are provided, all `@org/<team-name>` entries in [CODEOWNERS](../CODEOWNERS) are **non-functional placeholders** and do **not** provide active GitHub approval enforcement. Before enabling branch protection ("Require review from Code Owners") on `main`, repository administrators MUST:
> 1. Provision or map real GitHub teams/handles for every listed domain (including `/docs/`).
> 2. Replace all `@org/*` placeholders in `CODEOWNERS` and verify zero unresolved owners in GitHub.
> 3. Configure `main` branch protection with required CI checks (`Validate AI-Standards`) and Code Owner reviews.

| Change Tier | Examples | Required Process | Required Approvals (`CODEOWNERS`) |
|---|---|---|---|
| **Tier 1 — `PATCH`** | Typo fixes, wording clarity, additional examples, broken link fixes | Pull Request + automated checks pass | 1 Domain Owner or Standards Maintainer |
| **Tier 2 — `MINOR`** | New standard in an existing domain, new stack overlay, new skill/workflow/template/profile | Pull Request with impact summary + automated checks pass | Domain Owner + 1 Standards Maintainer |
| **Tier 3 — `MAJOR` / Cross-cutting** | New/changed `MUST` rules in Core, breaking conventions, schema changes, governance changes | **RFC required** -> Comment window (3–5 business days) -> ADR (if architectural) -> Pull Request + Migration notes | Architecture Guild + Standards Maintainers + affected Domain Owner(s) (e.g., Security Guild for security rules) |

## 2. Pull Request Workflow

1. **Branch naming:** Use descriptive branch prefixes:
   - `feat/<scope>-<short-topic>` (e.g., `feat/java-jpa-transactions`)
   - `fix/<scope>-<short-topic>`
   - `rfc/<number>-<short-topic>`
2. **Authoring:** Follow [authoring-guide.md](authoring-guide.md) and start from `templates/standard-doc-template.md`.
3. **ID Registration:** If creating a new standard, reserve its next sequential ID in `governance/standard-id-registry.yaml`.
4. **Update Navigation:** Update `INDEX.md` (if adding a new top-level domain/stack/workflow) and `CHANGELOG.md` under `[Unreleased]`.
5. **Open PR:** Complete `.github/PULL_REQUEST_TEMPLATE.md` accurately.
6. **Automated Quality Gates (GitHub Actions):**
   - YAML frontmatter validation against `schemas/*.schema.json`.
   - Standard ID uniqueness and registry consistency check.
   - Internal relative link integrity check.
   - Markdown structure and formatting check.
7. **Review & Merge:** Merge only after all required `CODEOWNERS` approvals and CI checks pass. Prefer squash merges with Conventional Commit titles.

## 3. RFC Process (For Tier 3 Changes)

1. Copy `templates/rfc-template.md` into `governance/rfcs/RFC-XXXX-<slug>.md`.
2. Open a PR with status `Proposed` and tag relevant guilds/owners.
3. Allow a minimum **3–5 business days** review window for cross-team feedback.
4. Resolve open questions and record trade-offs.
5. Once approved, merge the RFC with status `Accepted` and implement the standard changes in follow-up PR(s) referencing the RFC.
6. If the RFC establishes a durable structural decision, record an ADR in `governance/adrs/`.

## 4. Consumer Project Exceptions (Local Overrides)

Projects that cannot immediately comply with a standard MUST NOT fork or modify synced files inside `.ai-standards/`. Instead:
- Document the exception in the consumer repository's local override file (e.g., `.ai-standards-local/overrides.md`).
- Overriding a `SHOULD` or `MAY` rule requires a brief justification and tech lead approval in the project repo.
- Overriding a `MUST` rule requires a project-level ADR, an explicit expiration/review date, and sign-off from the relevant domain owner (e.g., Security Guild for security standards).
