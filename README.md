# AI-Standards

A modular, model-agnostic, and language-agnostic engineering standards and AI-assisted software delivery governance platform designed for reuse across multiple projects.

## Goals

- **Single Source of Truth (SSOT):** Serve both engineers and AI assistants from one canonical, versioned repository.
- **Model-Agnostic & Tool-Agnostic:** Author standards in open Markdown + YAML frontmatter; project to AI tools (`AGENTS.md`, Antigravity/Gemini, Claude Code, etc.) via thin adapters.
- **Core + Technology Overlays:** Separate universal engineering principles from active technology-specific rules (Java Spring Boot, Angular, PostgreSQL, SQL Server, Oracle, MySQL/MariaDB), with Unity C# (`unity-csharp`) reserved/deferred for future onboarding.
- **Progressive Disclosure:** Keep standards atomic, uniquely identified, and indexed so AI tools load only task-relevant rules.
- **Governed & Auditable:** Enforce Semantic Versioning, RFC/ADR decision tracking, `CODEOWNERS` approval gates, and automated validation.

## System Architecture

`AI-Standards` is organized into five layers:

```text
L5. Distribution & Enforcement  -> Consumer manifests (ai-standards.yaml), Sync CLI, Linter/CI configs
L4. Adapter & Packaging         -> Profiles (profiles/*.yaml) & AI tool adapters (adapters/*)
L3. AI Enablement & Process     -> Workflows (workflows/), AI Skills (ai/skills/), Templates (templates/)
L2. Standards Knowledge         -> Core standards (standards/core/) & Tech stacks (standards/stacks/)
L1. Governance & Metadata       -> Policies, RFCs, ADRs, ID registry, JSON schemas, validators
```

See [ADR-0001](governance/adrs/ADR-0001-architecture-and-three-tier-standards.md) for the architectural rationale.

## Repository Structure

| Directory | Purpose |
|---|---|
| `docs/` | Consumer onboarding, pilot playbook, and operational guides |
| `governance/` | Versioning policy, approval workflow, authoring guide, ID registry, RFCs, and ADRs |
| `standards/core/` | Universal standards across 7 domains (SE, Architecture, Coding, Database, API, Security, Testing) |
| `standards/stacks/` | Active technology overlays (`java-spring-boot`, `angular`, `database/{postgresql,sqlserver,oracle,mysql}`); `unity-csharp` is reserved/deferred |
| `ai/` | Model-agnostic AI principles, reusable skills, and deferred agent placeholder (`ai/agents/README.md` — no AI agents created) |
| `workflows/` | Human + AI SDLC workflows (feature delivery, bugfix/RCA, architecture review, DB migration, release) |
| `templates/` | 9 standardized templates (Standard doc, RFC, ADR, Tech Spec, PR, Code Review Checklist, Test Plan, Project Manifest, Consumer CI Drift Check) |
| `profiles/` | Composable bundles mapping core + stack standards to project types |
| `adapters/` | Target projections for AI tools (`agents-md`, `antigravity`, `claude`) |
| `configs/` | Executable standard configurations (Java Checkstyle, Angular strict `tsconfig` & ESLint, SQLFluff; `unity/` reserved/deferred) |
| `schemas/` | JSON Schemas (Draft 2020-12) validating standards, skills, profiles, and project manifests |
| `tools/` | Validation and distribution/sync automation scripts |

## Phase Implementation & Acceptance Status

- **Phase 1 (Foundation & Governance):** Implemented and currently undergoing formal human acceptance review (remediation branch `fix/phase-1-acceptance`).
- **Phases 2–6 (Core Standards, Active Stacks, Workflows/Skills, Tooling/Adapters, Onboarding):** Drafted and present in the repository for reference and validation, **not yet formally accepted**—each phase requires explicit human acceptance review in sequence.
- **Deferred Scope:** Unity C# (`standards/stacks/unity-csharp/`, `configs/unity/`) and AI Agents (`ai/agents/`) are intentionally deferred and not active.

## Quick Navigation

- **Start routing (Humans & AI):** [INDEX.md](INDEX.md)
- **Adopt in a project (Onboarding & Pilot):** [docs/onboarding-and-pilot-guide.md](docs/onboarding-and-pilot-guide.md)
- **Author a standard:** [governance/authoring-guide.md](governance/authoring-guide.md)
- **Versioning & lifecycle:** [governance/versioning-policy.md](governance/versioning-policy.md)
- **Contribution & approval process:** [governance/contribution-and-approval.md](governance/contribution-and-approval.md)
- **Standard ID registry:** [governance/standard-id-registry.yaml](governance/standard-id-registry.yaml)
- **Release history:** [CHANGELOG.md](CHANGELOG.md)
