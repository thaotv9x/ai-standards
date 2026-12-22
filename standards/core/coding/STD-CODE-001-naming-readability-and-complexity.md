---
id: STD-CODE-001
title: Naming, Readability, and Complexity Control
domain: coding
layer: core
stacks:
  - all
status: active
version: 1.1.0
severity: must
extends: []
applies_to:
  - coding
  - clean-code
  - maintainability
owner: standards-maintainers
last_reviewed: 2026-12-22
---

# STD-CODE-001: Naming, Readability, and Complexity Control

## 1. Purpose & Context

Code is read far more frequently than it is written. Intention-revealing naming, bounded complexity, and automated formatting reduce onboarding cost, prevent maintenance defects, and enable both engineers and AI tools to reason accurately about behavior.

## 2. Scope

- **Applies to:** All hand-written production and test source code across all programming languages.
- **Out of scope:** Auto-generated code (OpenAPI clients, protocol stubs, tool-generated boilerplate), which SHOULD be isolated from hand-written source and excluded from manual formatting rules.

## 3. Rules

- **R1 (`MUST`):** Use intention-revealing, domain-aligned names for types, functions, variables, and constants. Avoid cryptic abbreviations (`tmp`, `val`, `mgr`, `proc`, `x1`) outside trivial loop counters.
- **R2 (`MUST`):** Follow the idiomatic casing and formatting conventions of the target language consistently across the repository, enforced by an automated formatter and linter.
- **R3 (`MUST NOT`):** Embed unexplained magic numbers or magic strings in business logic; extract them into named constants or enumerations with clear semantic meaning.
- **R4 (`MUST NOT`):** Leave dead code, unreachable branches, unused imports/variables, or blocks of commented-out code in merged commits (rely on Git history instead).
- **R5 (`SHOULD`):** Keep functions cohesive and bounded in complexity:
  - Target **<= 50 lines** per function/method, **<= 3 levels** of conditional nesting, and **cyclomatic complexity <= 12** (aligned with baseline executable linter configs; stack overlays or documented local overrides MAY define stricter or justified stack-specific thresholds).
  - Use early returns / guard clauses to flatten nested conditionals.
- **R6 (`SHOULD`):** Write comments to explain *why* (invariants, non-obvious trade-offs, external workarounds), not *what* the code obviously executes.
- **R7 (`SHOULD`):** Prefer immutability and pure functions where practical to minimize hidden side effects and shared mutable state.

## 4. Examples

### Good

```text
const MAX_LOGIN_ATTEMPTS = 5

function canAttemptLogin(account):
  if account.isLocked:
    return false
  if account.failedAttempts >= MAX_LOGIN_ATTEMPTS:
    return false
  return true
```

### Bad

```text
function chk(a):
  if !a.l:
    if a.f < 5: # Violates R1 (cryptic names), R3 (magic literal), R5 (unnecessary nesting)
      return true
  return false
```

## 5. Verification & Enforcement

- **Automated / CI:** Language-appropriate automated formatters and static linters (e.g., rulesets under `configs/`) enforcing style, unused-symbol removal, nesting depth, and cyclomatic complexity threshold (`<= 12`).
- **Code Review / AI Check:** Flag cryptic names, magic literals, excessive nesting or complexity, duplicated business logic, and commented-out code blocks.
- **Acceptance Criteria:**
  - **PASS:** Automated formatter and linter pass with zero errors (R2); names are domain-aligned (R1); zero unexplained magic literals in business logic (R3); zero unused imports, dead branches, or commented-out blocks (R4); functions exceeding complexity/nesting targets are decomposed or justified (R5).
  - **FAIL:** Failing formatter/linter checks, dead or commented-out code left in diff, unexplained magic literals in business rules, or unaddressed extreme complexity.

## 6. References

- Related Standards: [STD-CODE-002](STD-CODE-002-error-handling-and-defensive-boundaries.md), [STD-ARCH-001](../architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md)
- Executable Configs Overview: [configs/README.md](../../../configs/README.md)
