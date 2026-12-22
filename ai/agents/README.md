# Canonical AI Agents (`ai/agents/`)

Model-agnostic, provider-neutral canonical Agent blueprints conforming to [schemas/agent.schema.json](../../schemas/agent.schema.json) and authored from [templates/agent-blueprint-template.md](../../templates/agent-blueprint-template.md).

> **Single Source of Truth:** `ai/agents/` is the sole canonical source of Agent definitions. Provider-specific projections (`.agents/agents/` for Antigravity, `.claude/agents/` for Claude Code, and sequential instructions in `AGENTS.md`) are generated deterministically by [adapters/](../../adapters/README.md) and MUST NOT be hand-edited independently.

## Approved Agent Catalog (8 Independent Agents)

| ID | Name | Role Type | Permission Tier | Write Tools | Subagents | Model Tier | Stacks | Blueprint |
|---|---|---|---|---|---|---|---|---|
| `AGT-001` | `ai-orchestrator` | `orchestrator` | `read-only` | `false` | `true` | `tier-reasoning-high` | `all` | [AGT-001-ai-orchestrator.md](AGT-001-ai-orchestrator.md) |
| `AGT-002` | `solution-architect` | `architect` | `docs-write` | `true` | `false` | `tier-reasoning-high` | `all` | [AGT-002-solution-architect.md](AGT-002-solution-architect.md) |
| `AGT-003` | `backend-developer` | `builder` | `scoped-write` | `true` | `false` | `tier-coding-balanced` | `java-spring-boot` | [AGT-003-backend-developer.md](AGT-003-backend-developer.md) |
| `AGT-004` | `frontend-developer` | `builder` | `scoped-write` | `true` | `false` | `tier-coding-balanced` | `angular` | [AGT-004-frontend-developer.md](AGT-004-frontend-developer.md) |
| `AGT-005` | `database-engineer` | `builder` | `scoped-write` | `true` | `false` | `tier-coding-balanced` | `postgresql`, `mysql`, `sqlserver`, `oracle` | [AGT-005-database-engineer.md](AGT-005-database-engineer.md) |
| `AGT-006` | `security-reviewer` | `reviewer` | `read-only` | `false` | `false` | `tier-reasoning-high` | `all` | [AGT-006-security-reviewer.md](AGT-006-security-reviewer.md) |
| `AGT-007` | `qa-tester` | `tester` | `test-write` | `true` | `false` | `tier-coding-balanced` | `all` | [AGT-007-qa-tester.md](AGT-007-qa-tester.md) |
| `AGT-008` | `code-reviewer` | `reviewer` | `read-only` | `false` | `false` | `tier-reasoning-high` | `all` | [AGT-008-code-reviewer.md](AGT-008-code-reviewer.md) |

> **Design Note — Documentation Authoring:** There is intentionally **no** standalone `AGT-009` documentation agent. Documentation authoring is implemented as the shared reusable skill [SKL-011 (`documentation-authoring`)](../skills/core/SKL-011-documentation-authoring.md), bound to `AGT-001`, `AGT-002`, `AGT-003`, `AGT-004`, `AGT-005`, and `AGT-007` within their respective write scopes.

## Separation of Duties & Tool-Layer Enforcement

1. **Read-Only Reviewers (`AGT-006`, `AGT-008`):** Enforced at the schema layer (`schemas/agent.schema.json`) AND at the runtime tool permission layer (`disallowedTools: Write, Edit, Bash, NotebookEdit, Agent` + `permissionMode: plan` in Claude Code; `EnableWriteTools: false`, `EnableSubagentTools: false` in Antigravity).
2. **Orchestrator (`AGT-001`):** Plans, delegates, validates Task/Result Envelopes, and escalates HITL gates, with `enable_write_tools: false` and `allowed_write_paths: []` so it cannot directly edit production source code or approve merges.
3. **Architect (`AGT-002`):** Writes specs, OpenAPI contracts, and `proposed` ADRs only; cannot self-approve architectural decisions.
4. **Scoped Builders (`AGT-003`, `AGT-004`, `AGT-005`):** Strictly partitioned by technology stack and `allowed_write_paths` so parallel execution never overlaps files.
5. **QA Tester (`AGT-007`):** Creates and executes tests within test-only paths; cannot alter production implementation code to force green builds.
