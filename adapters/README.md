# AI Tool Adapters

Adapters project canonical, model-agnostic standards and skills from `AI-Standards` into thin target entry points consumed by specific AI tools without duplicating the source of truth.

## Active Adapters

| Directory | Target Tool / Standard | Generated Output(s) in Consumer Repo | Entry Point |
|---|---|---|---|
| `agents-md/` | Open cross-tool `AGENTS.md` convention | `AGENTS.md` | [adapter.mjs](agents-md/adapter.mjs) |
| `antigravity/` | Antigravity / Gemini | `.agents/rules/ai-standards.md`, `.agents/skills/<name>/SKILL.md` | [adapter.mjs](antigravity/adapter.mjs) |
| `claude/` | Claude Code | `CLAUDE.md`, `.claude/skills/<name>/SKILL.md` | [adapter.mjs](claude/adapter.mjs) |

Additional adapters (e.g., Cursor, GitHub Copilot) can be added as independent modules implementing `export function render(ctx)` without modifying Core Standards.
