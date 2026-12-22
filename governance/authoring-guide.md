# Standards Authoring Guide

Standards in `AI-Standards` are consumed by **both human engineers and AI systems**. Every document MUST be concise, unambiguous, verifiable, and model-agnostic.

## 1. Core Authoring Principles

1. **Atomic Scope:** One document covers one cohesive topic (target **80–250 lines**). Split broad topics into smaller linked documents so AI assistants load only relevant rules.
2. **Normative Precision (RFC 2119):**
   - `MUST` / `MUST NOT`: Mandatory requirement; violations fail code review or CI.
   - `SHOULD` / `SHOULD NOT`: Strong default; deviations require documented rationale.
   - `MAY`: Optional practice left to team discretion.
3. **Three-Tier Inheritance (No Duplication):**
   - **Core (`standards/core/`):** Universal, language-agnostic rules.
   - **Stack Overlay (`standards/stacks/<tech>/`):** Technology-specific realization of Core rules. Stack files MUST reference parent Core IDs via `extends: [STD-...]` and MUST NOT copy-paste Core rules.
   - **Project Override:** Handled strictly in consumer repositories, never inside `AI-Standards`.
4. **Model-Agnostic & Tool-Agnostic Language:**
   - Do not write instructions tied to a specific AI vendor, model name, or proprietary prompt syntax inside `standards/`, `workflows/`, or `ai/skills/`.
   - Tool-specific formatting belongs exclusively in `adapters/`.
5. **Verifiable Rules:** Every `MUST` rule SHOULD state how it is verified (human review checklist, AI check, or automated linter/CI tool).

## 2. Required Frontmatter

Every standard document MUST begin with YAML frontmatter conforming to `schemas/standard.schema.json`:

```yaml
---
id: STD-API-001
title: REST Resource Naming and URI Design
domain: api
layer: core
stacks:
  - all
status: active
version: 1.0.0
severity: must
extends: []
applies_to:
  - backend
  - rest-api
  - api-design
owner: architecture-guild
last_reviewed: 2026-12-22
---
```

### Field Guidelines
- `id`: Globally unique ID following the prefixes in `governance/standard-id-registry.yaml`.
- `layer`: `core` for universal standards, `stack` for technology overlays.
- `stacks`: `["all"]` for core standards; specific stack identifiers (e.g., `["java-spring-boot"]`, `["postgresql"]`, `["unity-csharp"]`) for overlays.
- `extends`: Empty `[]` for standalone core standards; list of Core IDs (e.g., `["STD-DB-001", "STD-DB-003"]`) when a stack overlay refines Core rules.
- `applies_to`: Concise lowercase kebab-case tags used by profiles and AI routing indexes.

## 3. File Naming Conventions

All repository artifacts MUST use lowercase `kebab-case` slugs and match the ID prefixes registered in [standard-id-registry.yaml](standard-id-registry.yaml):

| Artifact Type | Filename Pattern | Example | Notes |
|---|---|---|---|
| Core & Stack Standards | `STD-<PREFIX>-<NNN>-<kebab-slug>.md` | `STD-SE-001-git-branching-and-commits.md` | 3-digit sequence; YAML frontmatter required |
| AI Skills | `SKL-<NNN>-<kebab-slug>.md` | `SKL-001-code-review.md` | 3-digit sequence; YAML frontmatter required |
| AI Agents | `AGT-<NNN>-<kebab-slug>.md` | `AGT-001-ai-orchestrator.md` | 3-digit sequence; YAML frontmatter conforming to `schemas/agent.schema.json` |
| SDLC Workflows | `<kebab-slug>.md` *(documented exception)* | `workflows/feature-delivery.md` | Carries `WF-<NNN>` in YAML frontmatter, H1 heading & registry. Kept without `WF-` filename prefix to preserve stable profile/CLI paths |
| ADRs | `ADR-<NNNN>-<kebab-slug>.md` | `ADR-0001-architecture-and-three-tier-standards.md` | 4-digit sequence; indexed in `governance/adrs/README.md` |
| RFCs | `RFC-<NNNN>-<kebab-slug>.md` | `RFC-0001-api-versioning-update.md` | 4-digit sequence; indexed in `governance/rfcs/README.md` |

## 4. Recommended Document Structure

Use `templates/standard-doc-template.md` with these sections:

1. **Purpose & Context:** Short rationale explaining *why* the standard exists (2–4 sentences).
2. **Scope:** What this standard applies to and explicit non-goals.
3. **Rules:** Numbered, testable normative statements using `MUST`, `SHOULD`, `MAY`.
4. **Examples (Good vs. Bad):** Concrete, minimal snippets contrasting compliant vs. non-compliant patterns.
5. **Verification & Enforcement:** How engineers, AI reviewers, and CI/linters verify compliance (link to `configs/` if automated).
6. **References:** Related Standard IDs, ADRs, or external specifications (RFCs, OWASP, official framework docs).

## 5. Writing for AI Consumption (Progressive Disclosure)

- Lead with clear headings and bulleted normative rules; avoid long prose paragraphs.
- Prefer explicit rule IDs or numbered items (e.g., `R1`, `R2`) so AI reviews can cite exact rule violations (e.g., `Violates STD-SEC-002 (R3)`).
- Keep code examples short and representative—avoid dumping entire boilerplate files.
- Always link to related standards by relative path and Standard ID rather than repeating their content.
