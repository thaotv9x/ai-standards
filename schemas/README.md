# JSON Schemas (`schemas/`)

All schemas in `AI-Standards` target **JSON Schema Draft 2020-12** (`https://json-schema.org/draft/2020-12/schema`) with stable URN `$id` identifiers and are validated automatically by [tools/validate/validate-repo.mjs](../tools/validate/validate-repo.mjs), [tools/validate/test-phase4-contracts.mjs](../tools/validate/test-phase4-contracts.mjs), [tools/validate/test-runtime-guards.mjs](../tools/validate/test-runtime-guards.mjs), and [tools/validate/test-security-remediation.mjs](../tools/validate/test-security-remediation.mjs).

## Active Schemas (10)

| Schema | `$id` | Validates |
|---|---|---|
| [standard.schema.json](standard.schema.json) | `urn:ai-standards:schema:standard:1.0.0` | YAML frontmatter of all Core & Stack Standards (`standards/`) |
| [skill.schema.json](skill.schema.json) | `urn:ai-standards:schema:skill:1.0.0` | YAML frontmatter of all model-agnostic AI Skills (`ai/skills/`) |
| [profile.schema.json](profile.schema.json) | `urn:ai-standards:schema:profile:1.0.0` | Composable consumer project profiles (`profiles/*.yaml`, incl. `include.agents`) |
| [project-manifest.schema.json](project-manifest.schema.json) | `urn:ai-standards:schema:project-manifest:1.0.0` | Consumer repository manifests (`ai-standards.yaml`) |
| [agent.schema.json](agent.schema.json) | `urn:ai-standards:schema:agent:1.0.0` | Canonical Agent blueprints (`ai/agents/AGT-*.md`), enforcing strict read-only permissions on `reviewer` & `orchestrator` roles |
| [workflow.schema.json](workflow.schema.json) | `urn:ai-standards:schema:workflow:1.0.0` | SDLC workflows (`workflows/*.md`), enforcing `max_repair_attempts <= 2` and optional machine-readable `stage_contracts` / `delegates_to` |
| [mcp-policy.schema.json](mcp-policy.schema.json) | `urn:ai-standards:schema:mcp-policy:1.0.0` | Declarative MCP & tool permission policies (`ai/mcp/tool-permission-policy.yaml`), enforcing `default_deny: true`, `allow_auto_install_mcp: false`, `allow_production_db_credentials: false` |
| [task-envelope.schema.json](task-envelope.schema.json) | `urn:ai-standards:schema:task-envelope:1.0.0` | Pre-handoff `TaskEnvelope` and post-handoff `ResultEnvelope` contracts |
| [approval-record.schema.json](approval-record.schema.json) | `urn:ai-standards:schema:approval-record:1.0.0` | Externally issued, Ed25519-signed HITL approval records (`tools/runtime/approval-store.mjs`) |
| [audit-record.schema.json](audit-record.schema.json) | `urn:ai-standards:schema:audit-record:1.0.0` | Tamper-evident hash-chained JSONL execution audit records (`tools/runtime/audit-logger.mjs`) |
