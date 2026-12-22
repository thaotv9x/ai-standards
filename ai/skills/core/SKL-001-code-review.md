---
id: SKL-001
name: code-review
description: Performs a structured, standards-cited code review on a PR or diff across architecture, coding, security, and testing rules.
layer: core
stacks:
  - all
status: active
version: 1.0.0
standards_referenced:
  - STD-SE-001
  - STD-SE-002
  - STD-ARCH-001
  - STD-ARCH-002
  - STD-CODE-001
  - STD-CODE-002
  - STD-SEC-001
  - STD-SEC-002
  - STD-TEST-001
  - STD-TEST-002
inputs:
  - Git diff or Pull Request changeset
  - Target technology stack / project profile
  - Local project overrides file (if present)
outputs:
  - Prioritized review findings tagged [blocking], [suggestion], or [nit] with exact Standard ID citations
  - Overall merge readiness verdict (Approve / Request Changes)
triggers:
  - review this PR
  - review my diff
  - run code review
owner: standards-maintainers
---

# SKL-001: Standards-Driven Code Review

## 1. Objective

Inspect a Pull Request or local diff objectively against `AI-Standards` Core rules (and applicable Stack Overlays) and return concise, actionable feedback with exact Standard ID citations.

## 2. Procedure

1. **Load Context Selectively:** Identify the repository's profile/stack and check `.ai-standards-local/overrides.md` (if present). Pair with stack-specific review skills (`SKL-006`, `SKL-007`, `SKL-008`) when changes touch Java Spring Boot, Angular, or SQL migrations.
2. **Audit PR Hygiene (`STD-SE-001`, `STD-SE-002`):** Verify Conventional Commit PR title, focused scope, absence of dead code/debug prints/local files, and verification summary.
3. **Audit Boundaries & Reliability (`STD-ARCH-001`, `STD-ARCH-002`):** Check layer direction, absence of cyclic imports, DTO/entity isolation, explicit outbound I/O timeouts, idempotent retry safety, and structured logging with trace context.
4. **Audit Code Quality & Errors (`STD-CODE-001`, `STD-CODE-002`):** Flag unclear naming, magic literals, excessive nesting/complexity, swallowed exceptions, unclosed resources, or leaked internal error details.
5. **Audit Security (`STD-SEC-001`, `STD-SEC-002`):** Flag hardcoded secrets, missing server-side AuthN/AuthZ or object ownership checks, unvalidated inputs, SQL/XSS injection vectors, or unverified new dependencies.
6. **Audit Tests (`STD-TEST-001`, `STD-TEST-002`):** Verify behavior-focused tests for new logic, regression tests for bugfixes, absence of arbitrary sleeps/wall-clock coupling/real PII, and no unexplained skipped tests.

## 3. Output Format

Present findings grouped by severity:
- **`[blocking]`** — Violates a `MUST` / `MUST NOT` rule, introduces a bug, or poses a security/data risk. Must include `file:line`, `STD-XXX-NNN (Rn)`, impact, and concrete fix.
- **`[suggestion]`** — Violates a `SHOULD` rule or meaningful maintainability/performance improvement.
- **`[nit]`** — Minor style or clarity improvement (`MAY`).
- **Verdict:** `APPROVE` (zero `[blocking]` findings) or `REQUEST CHANGES` (list blocking count).
