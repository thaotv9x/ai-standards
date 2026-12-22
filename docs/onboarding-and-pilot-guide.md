# Consumer Project Onboarding & Pilot Guide

This guide walks engineering teams through adopting `AI-Standards` in Java Spring Boot, Angular, Database (PostgreSQL, MySQL/MariaDB, SQL Server, Oracle), and Fullstack repositories.

## 1. Quickstart (5-Minute Onboarding)

### Step 1: Add `ai-standards.yaml` to Your Repository Root
Copy `templates/ai-standards-manifest-template.yaml` into your consumer repository as `ai-standards.yaml` and choose one of the **8 active profiles**:

- **Primary profiles:** `java-spring-boot-service`, `angular-web-app`, `fullstack-java-angular`, `database-schema-repo` *(multi-engine backward-compatible bundle)*
- **Engine-specific DB profiles (recommended for single-engine DB repos):** `database-postgresql`, `database-mysql`, `database-sqlserver`, `database-oracle`

```yaml
schema_version: "1.0.0"

source:
  repo: https://github.com/<org>/AI_Standards.git
  version: v1.0.0

profile: java-spring-boot-service

sync_dir: .ai-standards
include_extras: []
exclude: []

ai_targets:
  - agents-md
  - antigravity
  - claude

overrides_file: .ai-standards-local/overrides.md
sync_configs: true
```

#### Example: Java Spring Boot + Oracle (Instead of PostgreSQL)
```yaml
profile: java-spring-boot-service
include_extras:
  - standards/stacks/database/oracle
exclude:
  - standards/stacks/database/postgresql/STD-PG-001-postgresql-standards.md
  - standards/stacks/database/postgresql/STD-PG-002-postgresql-indexing-concurrency-ops.md
```

### Step 2: Run the Sync CLI
From a pinned checkout of `AI-Standards` (Node.js 18+, zero dependencies):

```bash
# 1. Preview files that will be synced or pruned
node /path/to/AI_Standards/tools/sync/sync-standards.mjs --target . --dry-run

# 2. Perform sync & generate AI tool adapters (safely prunes verified obsolete managed outputs)
node /path/to/AI_Standards/tools/sync/sync-standards.mjs --target .

# 3. Verify zero drift (detects missing, modified, or stale generated outputs)
node /path/to/AI_Standards/tools/sync/sync-standards.mjs --target . --check
```

### Step 3: Commit Synced Outputs & Enable CI Drift Check
Commit the generated files to your repository:
- `ai-standards.yaml`
- `.ai-standards/` (read-only synced standards, agents, skills, workflows, policies, schemas, templates, `INDEX.md`, `SYNC_MANIFEST.json`)
- `.ai-standards-local/overrides.md` (your team's controlled exception log — never overwritten by sync)
- Adapter outputs matching `ai_targets`:
  - `agents-md`: `AGENTS.md` (with Sequential Role Execution Protocol)
  - `antigravity`: `.agents/rules/ai-standards.md`, `.agents/agents/<name>.md`, `.agents/skills/<name>/SKILL.md`
  - `claude`: `CLAUDE.md`, `.claude/agents/<name>.md`, `.claude/skills/<name>/SKILL.md`

Optionally copy `templates/consumer-ci-drift-check.yml` into `.github/workflows/ai-standards-check.yml` so GitHub Actions enforces `--check` on every Pull Request.

## 2. Upgrading Versions & Switching Profiles Safely

1. Review `CHANGELOG.md` in `AI-Standards` (especially **Migration Notes** for `MAJOR` releases).
2. Update `source.version` or `profile` in `ai-standards.yaml`.
3. Re-run `sync-standards.mjs --target .` against the target checkout.
   - Verified obsolete managed adapter files whose SHA-256 still matches `SYNC_MANIFEST.json` are pruned automatically.
   - User-authored custom agents/skills and `.ai-standards-local/overrides.md` are **never** deleted.
   - If you accidentally edited a generated adapter file, sync preserves your edits and exits with code `2` (`CONFLICT`); move valid overrides into `.ai-standards-local/overrides.md` and re-run with `--force` to reset.
4. Review the Git diff, resolve any newly introduced checks, and open a PR.

> **Never edit files inside `.ai-standards/` directly.** Document approved exceptions in `.ai-standards-local/overrides.md` following `governance/contribution-and-approval.md`.

## 3. Pilot Evaluation Checklist

When piloting `AI-Standards` on your first 1–2 repositories (recommended: 1 Java Spring Boot service + 1 Angular web app), evaluate after 1–2 sprints:

- [ ] **Context efficiency:** AI tools load only relevant stack standards and agents via progressive disclosure (`INDEX.md`) with zero cross-stack noise.
- [ ] **Review precision:** AI and human PR reviews consistently cite exact Standard IDs (`STD-* Rn`) with low false-positive rates.
- [ ] **Executable alignment:** Checkstyle / ESLint / strict `tsconfig` / SQLFluff rules align cleanly with written standards.
- [ ] **Drift & upgrade hygiene:** Consumer CI `--check` passes reliably and profile switches leave zero stale generated adapter files.
- [ ] **Feedback loop:** Any friction or missing rules are fed back into `AI-Standards` via PR or RFC (`governance/rfcs/`).
