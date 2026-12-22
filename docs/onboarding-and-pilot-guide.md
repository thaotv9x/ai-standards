# Consumer Project Onboarding & Pilot Guide

This guide walks engineering teams through adopting `AI-Standards` (`v1.0.0`) in Java Spring Boot, Angular, Database, and Fullstack repositories.

## 1. Quickstart (5-Minute Onboarding)

### Step 1: Add `ai-standards.yaml` to Your Repository Root
Copy `templates/ai-standards-manifest-template.yaml` into your consumer repository as `ai-standards.yaml` and configure your profile and AI tool targets:

```yaml
schema_version: "1.0.0"

source:
  repo: https://github.com/<org>/AI_Standards.git
  version: v1.0.0

# Choose one: java-spring-boot-service | angular-web-app | database-schema-repo | fullstack-java-angular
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
```

### Step 2: Run the Sync CLI
From a pinned checkout of `AI-Standards` (at tag `v1.0.0`, Node.js 18+, zero dependencies):

```bash
# 1. Preview files that will be synced
node /path/to/AI_Standards/tools/sync/sync-standards.mjs --target . --dry-run

# 2. Perform sync & generate AI tool adapters
node /path/to/AI_Standards/tools/sync/sync-standards.mjs --target .

# 3. Verify zero drift
node /path/to/AI_Standards/tools/sync/sync-standards.mjs --target . --check
```

### Step 3: Commit Synced Outputs & Enable CI Drift Check
Commit the generated files to your repository:
- `ai-standards.yaml`
- `.ai-standards/` (read-only synced standards, skills, workflows, templates, `INDEX.md`, `SYNC_MANIFEST.json`)
- `.ai-standards-local/overrides.md` (your team's controlled exception log)
- Adapter outputs matching `ai_targets`: `AGENTS.md`, `CLAUDE.md`, `.claude/skills/`, `.agents/rules/`, `.agents/skills/`

Optionally copy `templates/consumer-ci-drift-check.yml` into `.github/workflows/ai-standards-check.yml` so GitHub Actions enforces `--check` on every Pull Request.

## 2. Upgrading Versions Safely

1. Review `CHANGELOG.md` in `AI-Standards` (especially **Migration Notes** for `MAJOR` releases).
2. Update `source.version` in `ai-standards.yaml` (e.g., `v1.0.0` -> `v1.1.0`).
3. Re-run `sync-standards.mjs --target .` against the new tag checkout.
4. Review the Git diff, resolve any newly introduced checks, and open a PR.

> **Never edit files inside `.ai-standards/` directly.** Document approved exceptions in `.ai-standards-local/overrides.md` following `governance/contribution-and-approval.md`.

## 3. Pilot Evaluation Checklist

When piloting `AI-Standards` on your first 1–2 repositories (recommended: 1 Java Spring Boot service + 1 Angular web app), evaluate after 1–2 sprints:

- [ ] **Context efficiency:** AI tools load only relevant stack standards via progressive disclosure (`INDEX.md`) with zero cross-stack noise.
- [ ] **Review precision:** AI and human PR reviews consistently cite exact Standard IDs (`STD-* Rn`) with low false-positive rates.
- [ ] **Executable alignment:** Checkstyle / ESLint / strict `tsconfig` / SQLFluff rules align cleanly with written standards.
- [ ] **Drift & upgrade hygiene:** Consumer CI `--check` passes reliably and version upgrades take < 10 minutes.
- [ ] **Feedback loop:** Any friction or missing rules are fed back into `AI-Standards` via PR or RFC (`governance/rfcs/`).
