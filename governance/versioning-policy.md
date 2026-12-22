# Versioning and Lifecycle Policy

This policy defines how `AI-Standards` versions releases, tracks individual document revisions, and manages deprecation without breaking downstream projects.

## 1. Two-Level Versioning Model

### 1.1 Repository Release Version (Git Tags)
Consumer projects MUST pin a repository release tag using Semantic Versioning (`vMAJOR.MINOR.PATCH`):

- **`MAJOR` (`vX.0.0`):** Breaking standard changes:
  - Promoting a rule from `SHOULD`/`MAY` to `MUST`.
  - Introducing a mandatory convention that invalidates previously compliant projects.
  - Removing a `deprecated` standard, profile, or schema field.
  - Changing schema contracts in a backward-incompatible way.
  - **Requirement:** Every `MAJOR` release MUST include a migration section in `CHANGELOG.md` (or a dedicated `MIGRATION.md`).
- **`MINOR` (`vX.Y.0`):** Backward-compatible additions:
  - Adding a new standard document, technology stack overlay, skill, workflow, profile, template, or adapter.
  - Adding optional `SHOULD`/`MAY` recommendations or new schema optional fields.
  - Marking an existing standard as `deprecated` (while keeping it available).
- **`PATCH` (`vX.Y.Z`):** Non-breaking refinements:
  - Fixing typos, broken links, or formatting.
  - Clarifying wording or adding examples without altering normative intent.
  - Bug fixes in validation or sync tooling.

### 1.2 Document Version (Frontmatter)
Every standard document carries its own `version: X.Y.Z` in YAML frontmatter to track per-document evolution independently of repository releases.

## 2. Standard Lifecycle States

Each standard moves through a controlled lifecycle recorded in frontmatter `status`:

```text
draft -> proposed -> active -> deprecated -> retired
```

| Status | Meaning | Consumer Enforcement |
|---|---|---|
| `draft` | Work in progress; incomplete or exploratory | Ignored by sync/enforcement |
| `proposed` | Submitted via PR/RFC for review and feedback | Informational only |
| `active` | Approved and in force for target scope | Enforced according to `severity` (`must`/`should`/`may`) |
| `deprecated` | Still valid temporarily; scheduled for retirement or replacement | Emit warning; MUST specify `sunset_date`, and MUST specify `superseded_by` when a replacement exists |
| `retired` | No longer active; kept for historical traceability only | Not synced to new projects |

## 3. Deprecation & Removal Rules

1. An `active` standard MUST NOT be deleted directly.
2. It MUST first enter `deprecated` in a `MINOR` release with:
   - `sunset_date` (`MUST` — recommended minimum notice window: **1 minor cycle or 90 days**).
   - `superseded_by` (`MUST` when a replacement standard exists; omit when retiring without a replacement).
   - Clear migration instructions inside the document.
3. Moving from `deprecated` to `retired` (or removing from default profiles) MUST occur only in a `MAJOR` release.

## 4. Commit and Changelog Conventions

- Commits MUST follow **Conventional Commits**:
  - `feat(<scope>): ...` -> triggers `MINOR`
  - `fix(<scope>): ...` or `docs(<scope>): ...` -> triggers `PATCH`
  - `feat(<scope>)!: ...` or `BREAKING CHANGE:` footer -> triggers `MAJOR`
- `CHANGELOG.md` MUST be updated before tagging any release, grouped by `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, and `Migration Notes`.
