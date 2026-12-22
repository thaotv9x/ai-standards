# AI-Standards

A modular, model-agnostic, and language-agnostic engineering standards and AI-assisted software delivery governance platform designed for reuse across multiple projects.

## Goals

- **Single Source of Truth (SSOT):** Serve both engineers and AI assistants from one canonical, versioned repository.
- **Model-Agnostic & Tool-Agnostic:** Author standards, agents, skills, and workflows in open Markdown + YAML frontmatter; project to AI tools (`AGENTS.md`, Antigravity `.agents/`, Claude Code `.claude/`) via deterministic adapters.
- **Core + Technology Overlays:** Separate universal engineering principles (16 Core Standards) from active technology-specific rules (15 Stack Standards across Java Spring Boot, Angular, PostgreSQL, SQL Server, Oracle, MySQL/MariaDB), with Unity C# (`unity-csharp`) reserved/deferred.
- **Progressive Disclosure & Strict Separation of Duties:** Keep standards atomic and uniquely identified, enforce read-only tool permissions on code and security reviewers (`AGT-006`, `AGT-008`), validate Task/Result Envelopes at every handoff, and require Human-in-the-Loop (HITL) approvals for high-impact actions.
- **Governed & Auditable:** Enforce Semantic Versioning, RFC/ADR decision tracking, `CODEOWNERS` approval gates, and zero-dependency automated validation.

## System Architecture

`AI-Standards` is organized into five layers:

```text
L5. Distribution & Enforcement  -> Consumer manifests (ai-standards.yaml), Sync CLI, Linter/CI configs
L4. Adapter & Packaging         -> Profiles (profiles/*.yaml) & AI tool adapters (adapters/*)
L3. AI Enablement & Process     -> Canonical Agents (ai/agents/), Skills (ai/skills/), Orchestration, Workflows, Evaluation, Templates
L2. Standards Knowledge         -> 16 Core standards (standards/core/) & 15 Tech stack overlays (standards/stacks/)
L1. Governance & Metadata       -> Policies, RFCs, ADRs, ID registry, 8 JSON schemas (Draft 2020-12), validators
```

See [ADR-0001](governance/adrs/ADR-0001-architecture-and-three-tier-standards.md) for the architectural rationale.

## Repository Structure

| Directory | Purpose |
|---|---|
| `docs/` | Consumer onboarding, pilot playbook, and operational guides |
| `governance/` | Versioning policy, approval workflow, authoring guide, ID registry, RFCs, and ADRs |
| `standards/core/` | 16 accepted Core Standards across 7 domains (SE, Architecture, Coding, Database, API, Security, Testing) |
| `standards/stacks/` | 15 accepted Stack Standards (`java-spring-boot`, `angular`, `database/{postgresql,sqlserver,oracle,mysql}`); `unity-csharp` is reserved/deferred |
| `ai/` | Model-agnostic AI principles, 8 canonical Agents (`AGT-001..008`), 11 reusable Skills (`SKL-001..011`), Orchestration, Model Policy, MCP Policy, and Evaluation Benchmarks |
| `workflows/` | 7 orchestrated human + AI SDLC workflows (`WF-001..007`) with Task/Result Envelope handoffs and HITL gates |
| `templates/` | 12 standardized templates (Standard, Skill, Agent Blueprint, Workflow, RFC, ADR, Tech Spec, PR, Code Review Checklist, Test Plan, Project Manifest, Consumer CI Drift Check) |
| `profiles/` | 8 composable bundles mapping core + stack standards, agents, skills, workflows, templates, and configs |
| `adapters/` | Deterministic v2.0.0 target projections (`agents-md`, `antigravity`, `claude`) |
| `configs/` | Executable standard configurations (Java Checkstyle, Angular strict `tsconfig` & ESLint, SQLFluff; `unity/` reserved/deferred) |
| `schemas/` | 8 JSON Schemas (Draft 2020-12) validating standards, agents, skills, workflows, profiles, manifests, MCP policy, and Task/Result Envelopes |
| `tools/` | Zero-dependency validation (`validate-repo.mjs`, `test-phase4-contracts.mjs`) and profile sync/drift CLI (`sync-standards.mjs`) |

## Phase Implementation & Acceptance Status

- **Phase 1 (Foundation & Governance):** Formally accepted and merged into `main` (`f30e1f0`).
- **Phase 2 (Core Engineering Standards & Templates):** Formally accepted and merged into `main` (`0610c88`).
- **Phase 3 (Technology Stack Standards — 6 Active Groups):** Formally accepted with documented SQLFluff AM04 local runtime deferral and merged into `main` (`d0ad759`).
- **Phase 4 (AI Agents, Skills, Workflows & Orchestration):** Implemented on branch `phase4/ai-agents-workflows` and **pending formal human acceptance**.
- **Deferred Scope:** Unity C# (`standards/stacks/unity-csharp/`, `configs/unity/`) remains intentionally deferred.

## Quick Navigation

- **Start routing (Humans & AI):** [INDEX.md](INDEX.md)
- **Adopt in a project (Onboarding & Pilot):** [docs/onboarding-and-pilot-guide.md](docs/onboarding-and-pilot-guide.md)
- **Author a standard/agent/skill/workflow:** [governance/authoring-guide.md](governance/authoring-guide.md)
- **Versioning & lifecycle:** [governance/versioning-policy.md](governance/versioning-policy.md)
- **Contribution & approval process:** [governance/contribution-and-approval.md](governance/contribution-and-approval.md)
- **Standard ID registry:** [governance/standard-id-registry.yaml](governance/standard-id-registry.yaml)
- **Release history:** [CHANGELOG.md](CHANGELOG.md)
