# AI-Standards

A modular, model-agnostic, and language-agnostic engineering standards and AI-assisted software delivery governance platform designed for reuse across multiple projects.

## Goals

- **Single Source of Truth (SSOT):** Serve both engineers and AI assistants from one canonical, versioned repository.
- **Model-Agnostic & Tool-Agnostic:** Author standards, agents, skills, and workflows in open Markdown + YAML frontmatter; project to AI tools (`AGENTS.md`, Antigravity `.agents/`, Claude Code `.claude/`) via deterministic adapters with safe manifest-tracked lifecycle management.
- **Core + Technology Overlays:** Separate universal engineering principles (16 Core Standards) from active technology-specific rules (15 Stack Standards across Java Spring Boot, Angular, PostgreSQL, SQL Server, Oracle, MySQL/MariaDB), with Unity C# (`unity-csharp`) reserved/deferred.
- **Defense-in-Depth Verification:** Explicitly separate (1) declared policy, (2) generated configuration, (3) installed runtime enforcement (`verify-handoff.mjs`, opt-in `PreToolUse` hooks, `audit-logger.mjs`), and (4) verified host OS/container sandboxing.
- **Governed & Auditable:** Enforce Semantic Versioning, RFC/ADR decision tracking, `CODEOWNERS` approval gates, and zero-dependency offline CI validation.

## System Architecture

`AI-Standards` is organized into five layers:

```text
L5. Distribution & Runtime      -> Consumer manifests, Sync CLI (manifest-owned cleanup), Runtime/Approval Guards, Audit Logger, Sandbox/MCP Templates
L4. Adapter & Packaging         -> 8 Profiles (profiles/*.yaml) & 3 AI tool adapters v2.0.0 (adapters/*)
L3. AI Enablement & Evaluation  -> 8 Agents (ai/agents/), 11 Skills (ai/skills/), 7 Workflows, E2E Simulator, Offline Eval Harness, 12 Templates
L2. Standards Knowledge         -> 16 Core standards (standards/core/) & 15 Tech stack overlays (standards/stacks/)
L1. Governance & Metadata       -> Policies, RFCs, ADRs, ID registry, 10 JSON schemas (Draft 2020-12), validators
```

See [ADR-0001](governance/adrs/ADR-0001-architecture-and-three-tier-standards.md) for the architectural rationale.

## Repository Structure

| Directory | Purpose |
|---|---|
| `docs/` | Consumer onboarding (all 8 profiles & generated Agent paths) and pilot playbook |
| `governance/` | Versioning policy, approval workflow, authoring guide, ID registry, RFCs, and ADRs |
| `standards/core/` | 16 accepted Core Standards across 7 domains (SE, Architecture, Coding, Database, API, Security, Testing) |
| `standards/stacks/` | 15 accepted Stack Standards (`java-spring-boot`, `angular`, `database/{postgresql,sqlserver,oracle,mysql}`); `unity-csharp` is reserved/deferred |
| `ai/` | AI principles, 8 canonical Agents (`AGT-001..008`), 11 Skills (`SKL-001..011`), Orchestration, Model Policy, MCP Policy & disabled local template, Evaluation Benchmarks |
| `workflows/` | 7 orchestrated human + AI SDLC workflows (`WF-001..007`) with Task/Result Envelope handoffs and HITL gates |
| `templates/` | 12 standardized templates (Standard, Skill, Agent Blueprint, Workflow, RFC, ADR, Tech Spec, PR, Code Review Checklist, Test Plan, Project Manifest, Consumer CI Drift Check) |
| `profiles/` | 8 composable bundles mapping core + stack standards, agents, skills, workflows, templates, and configs |
| `adapters/` | Deterministic v2.0.0 target projections (`agents-md`, `antigravity`, `claude`) |
| `configs/` | Executable configs (Java Checkstyle, Angular TS/ESLint, SQLFluff), opt-in sandbox references (`configs/sandbox/`), and deferred `unity/` |
| `schemas/` | 10 JSON Schemas (Draft 2020-12) validating standards, agents, skills, workflows, profiles, manifests, MCP policy, Task/Result Envelopes, Signed Approvals, and Audit Records |
| `tools/` | Zero-dependency validation, adapter regression tests, runtime guards, tamper-evident audit logger, offline E2E simulator, evaluation harness, and sync CLI |

## Phase Implementation & Acceptance Status

- **Phase 1 (Foundation & Governance):** Formally accepted and merged into `main` (`f30e1f0`).
- **Phase 2 (Core Engineering Standards & Templates):** Formally accepted and merged into `main` (`0610c88`).
- **Phase 3 (Technology Stack Standards — 6 Active Groups):** Formally accepted with documented SQLFluff AM04 local runtime deferral and merged into `main` (`d0ad759`).
- **Phase 4 (AI Agents, Skills, Workflows & Orchestration):** Formally accepted with documented runtime limitations and merged into `main` (`0d45138`).
- **Phase 5 (Validation & Integration):** Implemented on branch `phase5/validation-integration` and **pending formal human acceptance** *(host OS/container sandboxing remains `NOT VERIFIED` locally)*.
- **Deferred Scope:** Unity C# (`standards/stacks/unity-csharp/`, `configs/unity/`) remains intentionally deferred.

## Quick Navigation

- **Start routing (Humans & AI):** [INDEX.md](INDEX.md)
- **Adopt in a project (Onboarding & Pilot):** [docs/onboarding-and-pilot-guide.md](docs/onboarding-and-pilot-guide.md)
- **Tools & Offline Verification Suite:** [tools/README.md](tools/README.md)
- **Host Sandbox Reference Templates:** [configs/sandbox/README.md](configs/sandbox/README.md)
- **Authoring Guide:** [governance/authoring-guide.md](governance/authoring-guide.md)
- **Standard ID registry:** [governance/standard-id-registry.yaml](governance/standard-id-registry.yaml)
- **Release history:** [CHANGELOG.md](CHANGELOG.md)
