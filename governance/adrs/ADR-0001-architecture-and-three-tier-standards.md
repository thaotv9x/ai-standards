# ADR-0001: Five-Layer Architecture and Three-Tier Standards Inheritance Model

- **ID:** ADR-0001
- **Status:** Accepted
- **Date:** 2026-12-22
- **Owners:** Standards Maintainers, Architecture Guild

## Context

Engineering teams build and maintain heterogeneous systems across multiple technology stacks (active: Java Spring Boot, Angular, PostgreSQL, SQL Server, Oracle, MySQL/MariaDB; deferred/reserved for future onboarding: Unity C#) while adopting diverse AI coding tools and LLM providers (`AGENTS.md`-compatible tools, Antigravity/Gemini, Claude Code, and future tools).

Without a unified governance platform:
- Standards are duplicated across repositories and drift out of sync.
- AI assistants receive inconsistent, overly verbose, or tool-locked prompts that degrade output quality and waste context.
- Breaking standard updates disrupt active projects unexpectedly.

## Decision

We adopt a **Five-Layer Modular Architecture** combined with a **Three-Tier Standards Inheritance Model**:

1. **Canonical Open Format (Model-Agnostic):**
   - All standards, workflows, and AI skills are authored in English using plain Markdown with schema-validated YAML frontmatter.
   - Tool-specific projections (`AGENTS.md`, Antigravity, Claude Code, etc.) live strictly in `adapters/` and are derived from canonical files rather than maintained separately.
2. **Three-Tier Inheritance (Language-Agnostic Core + Stack Overlays + Local Overrides):**
   - **Tier 1 (`standards/core/`):** Universal, language-agnostic rules across 7 domains.
   - **Tier 2 (`standards/stacks/`):** Technology-specific overlays extending Core via `extends: [STD-...]`, prohibiting copy-paste duplication of Core rules.
   - **Tier 3 (Consumer Repo Overrides):** Controlled project-level exceptions kept outside `AI-Standards` so synced files remain read-only.
3. **Progressive Disclosure via Atomic Docs & Routing Indexes:**
   - Each standard covers one focused topic, carries a globally unique Standard ID, and is discoverable via `INDEX.md` and `profiles/*.yaml` so AI tools load only relevant subsets.
4. **Two-Level SemVer & Profile-Based Distribution:**
   - Consumer repositories pin immutable Git release tags (`vMAJOR.MINOR.PATCH`) and select only the stack subset they need via a project manifest (`ai-standards.yaml`).
   - Executable linter/analyzer configs live alongside written standards in `configs/` to pair AI comprehension with deterministic CI enforcement.
5. **Deferred AI Agents:**
   - AI Agent definitions are intentionally deferred until core standards, stack overlays, and model-agnostic skills are established; only a placeholder contract exists in `ai/agents/` during initial phases.

## Consequences

### Positive
- Zero vendor lock-in across AI models, IDEs, or programming languages.
- Minimal context bloat when syncing standards into specialized repos (e.g., Unity repos never pull Spring Boot rules).
- Clear governance, traceability, and safe upgrades via SemVer and RFC/ADR gates.

### Trade-offs & Mitigations
- **Upfront governance overhead:** Mitigated by lightweight templates (`templates/`), tiered approval (fast path for `PATCH`), and automated GitHub Actions schema/link validation.
- **Adapter maintenance:** Mitigated by centering on `AGENTS.md` as the primary cross-tool baseline and keeping adapters thin.
