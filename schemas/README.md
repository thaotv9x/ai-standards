# JSON Schemas

This directory contains **JSON Schema Draft 2020-12** definitions used to validate `AI-Standards` metadata, bundles, multi-agent contracts, and downstream consumer manifests.

All schemas use non-network URN `$id` identifiers (`urn:ai-standards:schema:<name>:1.0.0`) to remain portable and independent of any host or organization domain.

## Schema Catalog

| Schema File | `$id` | Validates | Key Conditional Constraints |
|---|---|---|---|
| [standard.schema.json](standard.schema.json) | `urn:ai-standards:schema:standard:1.0.0` | YAML frontmatter of `standards/**/STD-*.md` | `layer=core` -> `stacks=["all"]`; `layer=stack` -> `extends` min 1 & `stacks` excludes `"all"`; `status=deprecated` -> requires `sunset_date` |
| [skill.schema.json](skill.schema.json) | `urn:ai-standards:schema:skill:1.0.0` | YAML frontmatter of `ai/skills/**/SKL-*.md` | `layer=core` -> `stacks=["all"]`; `layer=stack` -> `stacks` excludes `"all"` |
| [agent.schema.json](agent.schema.json) | `urn:ai-standards:schema:agent:1.0.0` | YAML frontmatter of `ai/agents/AGT-*.md` | `reviewer` & `orchestrator` -> `permission_tier="read-only"`, `enable_write_tools=false`, `allowed_write_paths=[]`; `orchestrator` -> `enable_subagent_tools=true` |
| [workflow.schema.json](workflow.schema.json) | `urn:ai-standards:schema:workflow:1.0.0` | YAML frontmatter of `workflows/*.md` | `max_repair_attempts <= 2`, valid `AGT-*`/`STD-*`/`SKL-*` references, explicit `hitl_gates` |
| [mcp-policy.schema.json](mcp-policy.schema.json) | `urn:ai-standards:schema:mcp-policy:1.0.0` | `ai/mcp/tool-permission-policy.yaml` | `default_deny=true`, `allow_auto_install_mcp=false`, `allow_production_db_credentials=false` |
| [task-envelope.schema.json](task-envelope.schema.json) | `urn:ai-standards:schema:task-envelope:1.0.0` | Pre/post-handoff Task & Result Envelopes | `permission_tier="read-only"` -> `allowed_write_paths=[]`; `envelope_type="result"` -> requires `result_status`, `verification_evidence`, `findings`, `open_questions` |
| [profile.schema.json](profile.schema.json) | `urn:ai-standards:schema:profile:1.0.0` | Project bundle manifests `profiles/*.yaml` | Required `name`, `version`, `description`, `stacks`, `include.{core_domains,stacks}` |
| [project-manifest.schema.json](project-manifest.schema.json) | `urn:ai-standards:schema:project-manifest:1.0.0` | Consumer repository `ai-standards.yaml` | Pinned SemVer Git tag (`vX.Y.Z`), `profile`, and non-empty `ai_targets` |

## Validation Scope Note

- Automated repository validation is executed via [tools/validate/validate-repo.mjs](../tools/validate/validate-repo.mjs).
- `governance/standard-id-registry.yaml` is validated programmatically for structure, uniqueness, and bidirectional disk parity; a dedicated `registry.schema.json` may be introduced in a future `MINOR` enhancement.
