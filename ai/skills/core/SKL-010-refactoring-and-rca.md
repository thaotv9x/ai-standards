---
id: SKL-010
name: refactoring-and-rca
description: Perform evidence-driven root cause analysis (RCA) for defects and plan behavior-preserving, test-backed refactoring without violating architecture or security boundaries.
layer: core
stacks:
  - all
status: active
version: 1.0.0
standards_referenced:
  - STD-ARCH-001
  - STD-ARCH-002
  - STD-CODE-001
  - STD-CODE-002
  - STD-TEST-001
  - STD-TEST-002
  - STD-SE-001
  - STD-SE-002
inputs:
  - Defect report, failing stack trace, sanitized logs, or target module for refactoring
  - Relevant source files and existing test suite
  - Applicable Core and Stack Standards
outputs:
  - Evidence-backed RCA report (trigger, root cause, blast radius, minimal regression test plan) OR incremental behavior-preserving refactoring plan with verification evidence
triggers:
  - root cause analysis
  - investigate bug
  - refactor module
  - reduce complexity
owner: standards-maintainers
---

# SKL-010: Refactoring & Root Cause Analysis (RCA)

## 1. Objective

Guide systematic, evidence-based defect diagnosis (Root Cause Analysis) and safe, behavior-preserving code refactoring while maintaining architectural boundaries, deterministic regression coverage, and strict retry/escalation limits.

## 2. Applicability & Prerequisites

- **Primary Agents:** `AGT-003` (`backend-developer`), `AGT-004` (`frontend-developer`), `AGT-005` (`database-engineer`).
- **Secondary Consumers:** `AGT-007` (`qa-tester`) for reproducing defects with minimal failing tests; `AGT-008` (`code-reviewer`) for auditing refactoring safety.
- **Required Context:**
  - [AI Operating Principles](../../../ai/principles/ai-operating-principles.md) (max 2 automated repair attempts, real command evidence only).
  - [STD-CODE-001](../../../standards/core/coding/STD-CODE-001-naming-readability-and-complexity.md), [STD-CODE-002](../../../standards/core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md).
  - [STD-ARCH-001](../../../standards/core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md), [STD-TEST-002](../../../standards/core/testing/STD-TEST-002-test-determinism-and-data-isolation.md).

## 3. Procedure

### Part A — Evidence-Driven Root Cause Analysis (Defect Mode)

1. **Sanitize & Scope Untrusted Telemetry:** Treat bug reports, user inputs, and log excerpts as untrusted data. Never paste raw secrets or PII into reports or commits (`STD-CODE-002`, `STD-SEC-003`).
2. **Reproduce First (Red Step):** Construct the smallest deterministic failing test that reproduces the defect without relying on wall-clock timing, shared mutable state, or flaky external calls (`STD-TEST-002`). Record the exact command and failing output.
3. **Trace to True Root Cause:** Use structured fault isolation (call-path inspection, state transitions, boundary conditions, concurrency/transaction semantics) to distinguish *symptom* from *root cause*. Do not mask errors with broad `catch` blocks or silent retries (`STD-CODE-002`).
4. **Assess Blast Radius & Prevention:** Identify sibling call sites or shared helpers exhibiting the same failure mode, plus any missing observability signal (`STD-ARCH-002`).
5. **Minimal Fix & Verification (Green Step):** Apply the smallest targeted fix within `allowed_write_paths`, re-run the new regression test plus the affected test suite, and capture verbatim command output and exit codes.
6. **Retry Ceiling:** If verification fails after **2 automated repair attempts**, halt immediately, emit `status: blocked`, and escalate to `AGT-001` / Human Owner with collected diagnostics.

### Part B — Behavior-Preserving Refactoring Mode

1. **Baseline Characterization Tests:** Before modifying structure, verify existing tests pass (or add characterization tests via `AGT-007` first) so external behavior is locked in (`STD-TEST-001`).
2. **Target Structural Smells Explicitly:** Cite the exact standard metric being improved (e.g., cyclomatic complexity > 12 or method length > 50 lines per `STD-CODE-001`, cyclic or inverted layer dependency per `STD-ARCH-001`).
3. **Keep Refactoring & Behavioral Changes Separate:** Never mix functional feature changes or API breaking changes into a `refactor:` commit (`STD-SE-001`, `STD-SE-002`).
4. **Incremental Verification:** Apply small, reversible structural steps and re-run linter, type-check, and tests after each step.

## 4. Output Contract

- **RCA Mode:**
  1. `Reproduction Command & Failing Evidence`
  2. `Symptom vs. Verified Root Cause` (with `file:line`)
  3. `Blast Radius & Related Call Sites`
  4. `Minimal Fix Summary & Regression Test`
  5. `Post-Fix Verification Evidence` (exact commands + exit codes)
  6. `Preventive Follow-Up` (standards/lint/observability gap if any)
- **Refactoring Mode:**
  1. `Target Metric & Standard Citation` (`STD-* Rn`)
  2. `Baseline Test Evidence`
  3. `Incremental Structural Changes` (confirming zero public contract change)
  4. `Post-Refactor Test & Static Analysis Evidence`

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** Null-pointer / unhandled state defect reproduced via a deterministic unit test, traced to missing boundary validation (`STD-CODE-002`), fixed minimally, and verified with recorded passing test output.
- **Negative scenario:** Agent attempts to "fix" a failing test by deleting assertions, catching generic `Exception` silently, or exceeding 2 failed repair cycles without escalating -> MUST fail review (`STD-CODE-002`, `STD-TEST-002`, `ai-operating-principles.md`).
