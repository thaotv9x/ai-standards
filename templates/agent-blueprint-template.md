---
# Filename convention (governance/authoring-guide.md): AGT-<NNN>-<kebab-slug>.md
# Register the next sequential AGT-NNN ID in governance/standard-id-registry.yaml.
id: AGT-000
name: replace-agent-name
role_type: reviewer             # orchestrator | architect | builder | tester | reviewer
description: Concise single-sentence description of this agent's scope, boundaries, and non-goals (20-320 characters).
status: draft                   # draft | proposed | active | deprecated | retired
version: 0.1.0
model_tier: tier-reasoning-high # tier-reasoning-high | tier-coding-balanced | tier-fast-utility
permission_tier: read-only      # read-only | docs-write | test-write | scoped-write
enable_write_tools: false       # MUST be false for reviewer & orchestrator roles
enable_subagent_tools: false    # MUST be true ONLY for orchestrator
tool_allowlist:
  - fs.read
  - fs.search
  - git.read
tool_denylist:
  - fs.write
  - fs.delete
  - terminal.exec
  - git.push
  - db.prod
allowed_write_paths: []         # MUST be [] when permission_tier is read-only
stacks:
  - all
standards_bound:
  - STD-SE-001
skills_bound:
  - SKL-001
hitl_gates:
  - Escalate unresolved blocking conflicts to human owner
owner: ai-enablement-guild
---

# AGT-000: Replace With Agent Title

## 1. Mission & Strict Boundaries

- **Owns:** Concrete responsibilities this agent executes.
- **Does NOT Own (Non-Goals):** Explicit exclusions preserving separation of duties.

## 2. Authoritative Standards & Skills

- **Bound Core / Stack Standards:** List relative Markdown links to `STD-*` files.
- **Bound Skills:** List relative Markdown links to `SKL-*` files.
- **Local Overrides:** Inspect `.ai-standards-local/overrides.md` before flagging `SHOULD`/`MAY` deviations.

## 3. Runtime Permissions & Enforcement Separation

- **Declared Policy:** Summarize allowed read/write/exec scope.
- **Expected Runtime Enforcement:** Specify tool allowlist/denylist (`tools`/`disallowedTools` in Claude Code, `EnableWriteTools`/`EnableSubagentTools` in Antigravity, OS/container sandbox boundaries).
- **Mandatory HITL Gates:** Actions requiring explicit human sign-off before execution.

## 4. Handoff Contract (Task & Result Envelopes)

- **Consumes:** Validated `TaskEnvelope` conforming to `schemas/task-envelope.schema.json`.
- **Produces:** Validated `ResultEnvelope` with `result_status`, `verification_evidence`, `findings` (citing `STD-* Rn`), and `open_questions`.
- **Failure & Retry Rule:** Max 2 repair attempts; halt and return `BLOCKED` or `NEEDS_HUMAN_APPROVAL` with diagnostics if unresolved.
