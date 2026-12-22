# Host Sandbox, Workspace Staging & PreToolUse Reference Configurations (`configs/sandbox/`)

Opt-in reference templates and tools for isolating AI Agent execution on developer workstations and CI runners.

> **FIVE DISTINCT ENFORCEMENT LEVELS (NEVER CONFLATE):**
> 1. **Policy declaration:** Rules in `ai/mcp/tool-permission-policy.yaml` and `ai/agents/AGT-*.md`.
> 2. **Configuration / reference template:** Adapter outputs (`.claude/agents/`, `.agents/agents/`) and files in this directory.
> 3. **Unit-tested implementation:** Verified by `tools/validate/test-security-remediation.mjs` in ephemeral temp directories.
> 4. **Installed and active runtime enforcement:** Consumer repo explicitly installs `.claude/settings.json` hooks, runs `stage-clean-workspace.mjs`, and wires `verify-handoff.mjs` + `approval-store.mjs` into its orchestrator.
> 5. **Verified host OS / container isolation:** Target workstation or CI runner builds and runs the container, empirically confirming non-root, read-only rootfs, dropped capabilities, network isolation, and inaccessibility of host secrets.
>
> **Existence or unit-testing of these reference templates does NOT prove host OS/container isolation and does NOT authorize autonomous Agent execution on an unsandboxed workstation.**

## Reference Artifacts (Opt-In — Never Auto-Installed)

| File | Purpose | Enforcement Layer & Known Limitations |
|---|---|---|
| [stage-clean-workspace.mjs](stage-clean-workspace.mjs) | Copies non-secret workspace files into an isolated staging directory (`AI_STANDARDS_STAGED_WORKSPACE`), strictly excluding `.env*`, `*.pem`, `*.key`, `id_rsa`, `id_ed25519`, `.ssh/`, `.aws/`, `.azure/`, `.gcloud/`, `.kube/`, `credentials*`, `application-prod.*`, and skipping all symlinks | Host-side pre-container staging (**unit-tested**; must be invoked before starting the container) |
| [devcontainer.sandbox.json](devcontainer.sandbox.json) | Standard Devcontainer specification using ONLY real Docker/Devcontainer properties (`remoteUser: "node"`, `--read-only`, `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--pids-limit=256`, `--memory=4g`, `--cpus=2`, `--tmpfs=/tmp:rw,noexec,nosuid`, `--network=none`) mounting `${localEnv:AI_STANDARDS_STAGED_WORKSPACE}` (NOT raw `${localWorkspaceFolder}`) | Host OS / Container (**NOT VERIFIED** locally — Docker daemon not running on reference workstation) |
| [claude-write-scope-hook.mjs](claude-write-scope-hook.mjs) | Opt-in Claude Code `PreToolUse` hook enforcing `AI_STANDARDS_ALLOWED_WRITE_PATHS` and protected credential patterns (parity with `verify-handoff.mjs`) before `Write`/`Edit`/`MultiEdit`/`NotebookEdit` execute | **Unit-tested; NOT installed by default.** **CRITICAL LIMITATION:** Does NOT restrict `Bash` or other shell/process tools; `Bash` bypasses this hook unless container/OS isolation is active |

## Why Isolated Workspace Staging Is Required (No Custom Docker Keys)

Docker and Devcontainers do **not** enforce custom JSON metadata properties. Directly bind-mounting `${localWorkspaceFolder}` exposes untracked `.env`, `.env.local`, `.env.production`, private keys, and symlinked host files to any `Bash` process inside the container. Therefore:

1. Run `node configs/sandbox/stage-clean-workspace.mjs --source <repo> --dest <clean-staging-dir>`.
2. Export `AI_STANDARDS_STAGED_WORKSPACE=<clean-staging-dir>` and launch the Devcontainer.
3. Because secret files and symlinks are omitted from `<clean-staging-dir>`, they physically do not exist inside `/workspace` even if a builder invokes `Bash`.
4. Never bind-mount `~/.ssh`, `~/.aws`, `~/.azure`, `~/.config/gcloud`, `~/.kube`, or host `.env` files, and never pass host credentials via `containerEnv`.

## Bash & Process-Execution Bypass Disclosure

- `claude-write-scope-hook.mjs` inspects ONLY `Write`, `Edit`, `MultiEdit`, and `NotebookEdit`. It returns exit `0` for `Bash`.
- For read-only Agents (`AGT-001`, `AGT-006`, `AGT-008`), `Bash` MUST be blocked at the provider layer (`disallowedTools` in `.claude/agents/*.md`, `EnableWriteTools: false` in Antigravity).
- For scoped builders/testers (`AGT-003..005`, `AGT-007`) that require `Bash`, preventing out-of-scope or secret access requires **both** container isolation (staged workspace + `--read-only` + `--network=none`) **and** post-handoff diff verification (`tools/runtime/verify-handoff.mjs`).

## Deployment Prerequisites

1. Rootless Docker, Podman, or hardened Docker Engine with user-namespace remapping.
2. Live container verification test (build, run, attempt to access `.env` / `~/.ssh`, verify non-root UID, read-only rootfs, dropped caps, and `--network=none`) before authorizing autonomous execution.
3. External human-controller Ed25519 signing keys stored strictly outside the staged workspace and container environment.
