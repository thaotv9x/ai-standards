---
id: SKL-004
name: tech-spec-authoring
description: Drafts or critiques a Technical Specification aligned with templates/tech-spec-template.md and Core Architecture, API, Database, Security, and Testing standards.
layer: core
stacks:
  - all
status: active
version: 1.0.0
standards_referenced:
  - STD-ARCH-001
  - STD-ARCH-002
  - STD-DB-001
  - STD-DB-002
  - STD-API-001
  - STD-API-002
  - STD-SEC-001
  - STD-SEC-002
  - STD-TEST-001
inputs:
  - Feature requirements, problem statement, or existing draft tech spec
  - Target project profile and architectural context
outputs:
  - Completed Technical Specification following templates/tech-spec-template.md (or structured gap critique of an existing draft)
triggers:
  - write tech spec
  - review tech spec
  - design this feature
owner: architecture-guild
---

# SKL-004: Technical Specification Authoring & Review

## 1. Objective

Produce concise, decision-complete Technical Specifications before coding begins—or audit draft specs for missing NFRs, boundary leaks, migration hazards, and security gaps.

## 2. Procedure

1. **Follow Canonical Structure:** Structure output strictly according to `templates/tech-spec-template.md` (Context & Non-Goals, Functional Flows, Architecture Boundaries, API Contracts, Data Model & Migration, Security, Observability, Alternatives, Test & Rollout Plan, Open Questions).
2. **Verify Architecture & NFRs (`STD-ARCH-001`, `STD-ARCH-002`):** Ensure module boundaries and dependency directions are explicit; define timeouts, idempotency, retries, failure fallbacks, and structured log/metric signals.
3. **Verify Contracts & Schema (`STD-API-001..002`, `STD-DB-001..002`):** Specify OpenAPI changes, RFC 9457 error codes, backward compatibility, expand-and-contract migration phases, and rollback triggers.
4. **Verify Security & Testing (`STD-SEC-001..002`, `STD-TEST-001`):** Document AuthN/AuthZ rules, object ownership checks, secret handling, and unit/integration/contract test coverage.
5. **Surface Trade-offs Explicitly:** Always include at least two alternatives considered and highlight open questions requiring human sign-off rather than silently assuming policy.

## 3. Output Format

- **Authoring mode:** A clean Markdown document ready to save and review.
- **Critique mode:** Section-by-section gap checklist referencing exact `STD-*` rules and blocking design questions.
