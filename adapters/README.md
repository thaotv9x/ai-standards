# AI Tool Adapters

Adapters project canonical, model-agnostic standards, agents (`ai/agents/`), skills (`ai/skills/`), and workflows (`workflows/`) into thin target entry points consumed by specific AI tools without duplicating or hand-editing copies across providers. Every generated artifact carries traceability metadata referencing its canonical source path and `adapter_version`.

## Active Adapters (v2.0.0)

| Directory | Target Tool / Standard | Generated Output(s) in Consumer Repo | Runtime Permission Enforcement | Entry Point |
|---|---|---|---|---|
| `agents-md/` | Open cross-tool `AGENTS.md` convention (Generic) | `AGENTS.md` (with explicit Sequential Role Execution Protocol) | **Declared policy only** unless host enforces sandboxing; never claims native parallel multi-agent execution | [adapter.mjs](agents-md/adapter.mjs) |
| `antigravity/` | Antigravity / Gemini | `.agents/rules/ai-standards.md`, `.agents/skills/<name>/SKILL.md`, `.agents/agents/<name>.md` | **Host-enforced when mapped to `define_subagent`** (`EnableWriteTools: false` for `AGT-001`, `AGT-006`, `AGT-008`; `EnableSubagentTools: true` ONLY for `AGT-001`) | [adapter.mjs](antigravity/adapter.mjs) |
| `claude/` | Claude Code | `CLAUDE.md`, `.claude/skills/<name>/SKILL.md`, `.claude/agents/<name>.md` | **Tool-layer enforced via frontmatter** (`tools: Read, Grep, Glob`, `disallowedTools: Write, Edit, Bash, NotebookEdit, Agent`, `permissionMode: plan` for `AGT-006` & `AGT-008`) | [adapter.mjs](claude/adapter.mjs) |

## Policy vs. Runtime Enforcement Contract

Adapters NEVER claim that different providers offer identical native orchestration or sandboxing features:
- **Claude Code** enforces per-agent `tools` allowlists, `disallowedTools` blocklists, and `permissionMode` natively in `.claude/agents/*.md`.
- **Antigravity** reads `.agents/agents/*.md` blueprints and enforces tool separation when `define_subagent` is invoked with the declared `EnableWriteTools` and `EnableSubagentTools` booleans.
- **Generic (`AGENTS.md`)** runtimes execute roles sequentially; operators MUST NOT treat prompt-only read-only guidance as equivalent to tool-layer write blocking.

Additional adapters (e.g., Cursor, GitHub Copilot) can be added as independent modules implementing `export const ADAPTER_NAME`, `export const ADAPTER_VERSION`, and `export function render(ctx)` without modifying Core Standards or canonical Agent blueprints.
