# JSON Schemas

This directory contains **JSON Schema Draft 2020-12** definitions used to validate `AI-Standards` metadata, bundles, and downstream consumer manifests.

All schemas use non-network URN `$id` identifiers (`urn:ai-standards:schema:<name>:1.0.0`) to remain portable and independent of any host or organization domain.

## Schema Catalog

| Schema File | `$id` | Validates | Key Conditional Constraints |
|---|---|---|---|
| [standard.schema.json](standard.schema.json) | `urn:ai-standards:schema:standard:1.0.0` | YAML frontmatter of `standards/**/STD-*.md` | `layer=core` -> `stacks=["all"]`; `layer=stack` -> `extends` min 1 & `stacks` excludes `"all"`; `status=deprecated` -> requires `sunset_date` |
| [skill.schema.json](skill.schema.json) | `urn:ai-standards:schema:skill:1.0.0` | YAML frontmatter of `ai/skills/**/SKL-*.md` | `layer=core` -> `stacks=["all"]`; `layer=stack` -> `stacks` excludes `"all"` |
| [profile.schema.json](profile.schema.json) | `urn:ai-standards:schema:profile:1.0.0` | Project bundle manifests `profiles/*.yaml` | Required `name`, `version`, `description`, `stacks`, `include.{core_domains,stacks}` |
| [project-manifest.schema.json](project-manifest.schema.json) | `urn:ai-standards:schema:project-manifest:1.0.0` | Consumer repository `ai-standards.yaml` | Pinned SemVer Git tag (`vX.Y.Z`), `profile`, and non-empty `ai_targets` |

## Validation Scope Note

- Automated repository validation is executed via [tools/validate/validate-repo.mjs](../tools/validate/validate-repo.mjs).
- `governance/standard-id-registry.yaml` is currently validated programmatically for structure, uniqueness, and bidirectional disk parity; a dedicated `registry.schema.json` may be introduced in a future `MINOR` enhancement.
