---
id: STD-DOMAIN-000
title: Replace With Concise Standard Title
domain: software-engineering
layer: core
stacks:
  - all
status: draft
version: 0.1.0
severity: must
extends: []
applies_to:
  - replace-tag
owner: standards-maintainers
last_reviewed: 2026-12-22
---

# STD-DOMAIN-000: Replace With Concise Standard Title

## 1. Purpose & Context

Explain in 2–4 concise sentences *why* this standard exists and what failure mode or inconsistency it prevents.

## 2. Scope

- **Applies to:** Describe applicable services, modules, or workflows.
- **Out of scope:** Explicitly state what this standard does not govern.

## 3. Rules

Use RFC 2119 normative keywords (`MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`) with numbered IDs (`R1`, `R2`, ...) so reviews and AI assistants can cite exact rules.

- **R1 (`MUST`):** State a clear, testable mandatory rule.
- **R2 (`MUST NOT`):** State a clear prohibited pattern.
- **R3 (`SHOULD`):** State a strong default with conditions where deviation is acceptable.
- **R4 (`MAY`):** State an optional pattern if relevant.

## 4. Examples

### Good

```text
Minimal compliant example.
```

### Bad

```text
Minimal non-compliant example with brief note on which rule it violates (e.g., violates R1).
```

## 5. Verification & Enforcement

- **Automated / CI:** Specify linter, static analyzer, schema check, or config path under `configs/` (or `N/A — manual/AI review`).
- **Code Review / AI Check:** List concrete verification criteria a reviewer or AI assistant should inspect.

## 6. References

- Related Core/Stack Standards: *(e.g., `STD-ARCH-001`)*
- Related ADRs / External Specifications: *(links or RFC references)*
