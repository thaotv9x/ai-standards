# MCP & Tool Permission Governance (`ai/mcp/`)

Defines least-privilege tool and MCP access boundaries across all 8 Agents while **explicitly separating four distinct control layers**:

1. **Policy Exists:** Rules declared in [tool-permission-policy.yaml](tool-permission-policy.yaml) and Agent blueprints (`ai/agents/AGT-*.md`).
2. **Configuration Is Generated / Template Exists:** Opt-in, disabled-by-default [local-mcp-template.json](local-mcp-template.json) (placeholder paths only; zero production DB URIs; zero real secrets) and provider adapter outputs.
3. **Runtime Enforcement Is Installed:** Hard boundaries enforced by the host runtime or opt-in hooks (Claude Code `tools`/`disallowedTools`/`permissionMode` & `configs/sandbox/claude-write-scope-hook.mjs`, Antigravity `define_subagent` `EnableWriteTools: false`, post-handoff `tools/runtime/verify-handoff.mjs`). **Never claim an MCP server is operational or a tool is sandboxed merely because a policy or template file exists.**
4. **Host Sandbox Is Verified:** OS/container read-only rootfs, secret mount exclusions, ephemeral DB isolation, and network egress controls verified on the target host ([configs/sandbox/README.md](../../configs/sandbox/README.md)).

## Artifacts

- [tool-permission-policy.yaml](tool-permission-policy.yaml) — Declarative 7-category tool permission policy validated against [schemas/mcp-policy.schema.json](../../schemas/mcp-policy.schema.json).
- [local-mcp-template.json](local-mcp-template.json) — Disabled-by-default (`enabled: false`, `auto_install: false`, `default_mode: "read-only"`) opt-in local MCP reference template for human operators.

> **Hard Safety Rules:**
> - Autonomous installation of MCP servers is **PROHIBITED** (`allow_auto_install_mcp: false`).
> - Granting production database credentials to Agents is **PROHIBITED** (`allow_production_db_credentials: false`).
