---
id: SKL-004
name: tech-spec-authoring
description: Drafts or critiques a Technical Specification aligned with templates/tech-spec-template.md and Core Architecture, API, Database, Security, Privacy, CI/CD, and Testing standards.
layer: core
stacks:
  - all
status: active
version: 1.1.0
standards_referenced:
  - STD-ARCH-001
  - STD-ARCH-002
  - STD-DB-001
  - STD-DB-002
  - STD-API-001
  - STD-API-002
  - STD-SEC-001
  - STD-SEC-002
  - STD-SEC-003
  - STD-SE-003
  - STD-TEST-001
inputs:
  - Feature requirements, intake summary (SKL-009), or existing draft tech spec
  - Target project profile and architectural context
outputs:
  - Completed Technical Specification following templates/tech-spec-template.md (or section-by-section gap critique)
triggers:
  - write tech spec
  - review tech spec
  - design this feature
owner: architecture-guild
---

# SKL-004: Technical Specification Authoring & Review

## 1. Objective

Produce decision-complete Technical Specifications before implementation begins—or audit draft specifications for missing boundaries, NFRs, privacy classifications, migration hazards, or rollout gaps.

## 2. Applicability & Prerequisites

- **Primary Agents:** `AGT-002` (`solution-architect`); reviewed by `AGT-005`, `AGT-006` and approved by a human owner.

## 3. Procedure

1. **Follow Canonical Template:** Structure output strictly per `templates/tech-spec-template.md`.
2. **Architecture & Observability (`STD-ARCH-001..002`):** Define module boundaries, dependency direction, impacted consumers, timeout budgets, idempotent retries, liveness vs. readiness isolation, and structured trace telemetry.
3. **API & Data Contracts (`STD-API-001..002`, `STD-DB-001..002`):** Specify OpenAPI changes, canonical pagination, `Idempotency-Key` behavior, RFC 9457 `UPPER_SNAKE_CASE` error codes, <= 63-byte ASCII SQL identifiers, UTC timestamps, and Expand-and-Contract zero-downtime migrations.
4. **Security, Privacy & Audit (`STD-SEC-001..003`):** Specify AuthN/AuthZ + ownership checks, JWT/session/SSRF boundaries, 4-tier data classification, PII minimization/masking, retention/deletion workflow, and tamper-evident audit events.
5. **Testing, CI/CD & Rollout (`STD-TEST-001`, `STD-SE-003`):** Specify test pyramid coverage, immutable artifact promotion, feature flags, and rollback-by-digest triggers. Surface >= 2 alternatives and explicit open questions for human sign-off.

## 4. Output Contract

- **Authoring mode:** Complete Markdown spec ready for human review (`NEEDS_HUMAN_APPROVAL`).
- **Critique mode:** Section-by-section gap table citing exact `STD-*` rules and blocking design questions.

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** Spec containing all 6 template sections, PII classification, Expand-and-Contract plan, and >= 2 alternatives -> `PASS`.
- **Negative scenario:** Draft spec omitting PII classification for customer emails and lacking rollback plan for column rename -> `[blocking]` citing `STD-SEC-003 R1/R5` and `STD-DB-002 R2/R4`.
