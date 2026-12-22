# MCP & Tool Permission Governance

Defines least-privilege tool and MCP access boundaries across all 8 Agents while **explicitly separating four distinct control layers**:

1. **Declared Policy:** Rules stated in [tool-permission-policy.yaml](tool-permission-policy.yaml) and Agent blueprints (`ai/agents/AGT-*.md`).
2. **Actual Runtime / Tool Enforcement:** Hard boundaries enforced by the host runtime or sandbox (e.g., Claude Code `tools` / `disallowedTools` / `permissionMode`, Antigravity `define_subagent` `EnableWriteTools: false`, OS filesystem permissions, container network isolation, Git branch protection). **Never claim a tool is read-only or sandboxed unless this layer actually enforces it.**
3. **Static Validation:** Automated CI checks in [tools/validate/validate-repo.mjs](../../tools/validate/validate-repo.mjs) verifying `schemas/mcp-policy.schema.json`, `schemas/agent.schema.json`, and adapter projections.
4. **Audit Evidence:** Observed tool-call logs, exit codes, and human approval records attached to Result Envelopes.

> **Hard Safety Rules:**
> - Autonomous installation of MCP servers is **PROHIBITED** (`allow_auto_install_mcp: false`).
> - Granting production database credentials to Agents is **PROHIBITED** (`allow_production_db_credentials: false`).
