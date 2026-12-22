# Host Sandbox & PreToolUse Reference Configurations (`configs/sandbox/`)

Opt-in reference templates for isolating AI Agent execution on developer workstations and CI runners.

> **CRITICAL HONESTY & SAFETY NOTICE — FOUR DISTINCT CONTROL LEVELS:**
> 1. **Policy exists:** Declarative rules in `ai/mcp/tool-permission-policy.yaml` and `ai/agents/AGT-*.md`.
> 2. **Configuration is generated / template exists:** Adapter outputs (`.claude/agents/`, `.agents/agents/`) and the reference files in this directory.
> 3. **Runtime enforcement is installed:** Consumer repo explicitly enables Claude `PreToolUse` hooks or Antigravity `define_subagent` tool flags.
> 4. **Host OS / container sandbox is verified:** Target workstation or CI runner actively runs Agents inside an isolated non-root container with read-only rootfs, secret mount exclusions, and restricted network egress.
>
> **Existence of these reference templates does NOT prove host sandbox verification and does NOT authorize autonomous Agent execution on an unsandboxed workstation.**

## Reference Artifacts (Opt-In — Never Auto-Installed)

| File | Purpose | Enforcement Layer |
|---|---|---|
| [devcontainer.sandbox.json](devcontainer.sandbox.json) | Non-root, read-only rootfs, capability-dropped Devcontainer/Docker sandbox reference with resource limits and secret exclusions | Host OS / Container (when adopted by human operator) |
| [claude-write-scope-hook.mjs](claude-write-scope-hook.mjs) | Zero-dependency Claude Code `PreToolUse` hook template enforcing `allowed_write_paths` & protected-file blocking **before** `Write`/`Edit` executes | Pre-execution tool hook (when explicitly wired into `.claude/settings.json` by a human) |

## Host Prerequisites Before Enabling Container Sandboxing

1. Rootless Docker, Podman, or hardened Docker Engine with user-namespace remapping.
2. Never bind-mount host credential directories (`~/.ssh`, `~/.aws`, `~/.azure`, `~/.config/gcloud`, `~/.kube`, or production `.env` files) into the Agent container.
3. Run unit tests (`STD-TEST-002 R6`) with `--network=none` so tests cannot reach live external APIs or exfiltrate workspace data.
4. For integration tests (`AGT-005`, `AGT-007`), use isolated ephemeral Testcontainers with synthetic data ONLY—never expose production database subnets or credentials.

## Opt-In Wiring for Claude Code `PreToolUse` Write-Scope Hook

To enable pre-execution path enforcement in a consumer repository, a human maintainer copies `claude-write-scope-hook.mjs` into the consumer repository (or references `.ai-standards/configs/sandbox/claude-write-scope-hook.mjs`) and configures `.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write|Edit|NotebookEdit",
        "hooks": [
          {
            "type": "command",
            "command": "node .ai-standards/configs/sandbox/claude-write-scope-hook.mjs"
          }
        ]
      }
    ]
  }
}
```

Set `AI_STANDARDS_ALLOWED_WRITE_PATHS` (comma-separated globs matching the active Agent's `TaskEnvelope`) in the subagent launcher environment. If unset or empty (such as for read-only `AGT-006` / `AGT-008`), the hook fails closed and blocks all write operations.
