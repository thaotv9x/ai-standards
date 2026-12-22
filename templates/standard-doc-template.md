---
# Filename convention (governance/authoring-guide.md): STD-<PREFIX>-<NNN>-<kebab-slug>.md
# Replace STD-SE-000 with the next registered ID from governance/standard-id-registry.yaml
# Allowed Core prefixes: SE, ARCH, CODE, DB, API, SEC, TEST
# Allowed Stack prefixes: JAVA, ANG, PG, MSSQL, ORA, MYSQL (UNITY deferred/reserved)
id: STD-SE-000
title: Replace With Concise Standard Title
domain: software-engineering
layer: core                     # core (stacks: [all], extends: []) | stack (concrete stacks, extends >= 1 Core ID)
stacks:
  - all
status: draft                   # draft | proposed | active | deprecated | retired
version: 0.1.0
severity: must                  # must | should | may
extends: []                     # For layer: stack, list parent Core IDs (e.g., [STD-ARCH-001])
applies_to:
  - replace-tag
owner: standards-maintainers
last_reviewed: 2026-12-22
# Optional fields (uncomment when applicable per schemas/standard.schema.json):
# enforcement_configs:
#   - configs/<stack>/<config-file>
# sunset_date: 2027-06-30       # REQUIRED when status: deprecated
# superseded_by: STD-SE-004     # REQUIRED when status: deprecated and a replacement exists
---

# STD-SE-000: Replace With Concise Standard Title

## 1. Purpose & Context

Explain in 2–4 concise sentences *why* this standard exists and what engineering, reliability, or security failure mode it prevents. Keep Core standards language-agnostic and AI-model-independent.

## 2. Scope

- **Applies to:** Describe applicable services, modules, datasets, or delivery pipelines.
- **Out of scope:** Explicitly state boundaries and link to adjacent standards rather than duplicating their rules.

## 3. Rules

Use RFC 2119 normative keywords (`MUST`, `MUST NOT`, `SHOULD`, `SHOULD NOT`, `MAY`) with numbered IDs (`R1`, `R2`, ...) so reviews and AI assistants can cite exact rules unambiguously.

- **R1 (`MUST`):** State a clear, objectively verifiable mandatory requirement.
- **R2 (`MUST NOT`):** State a clear prohibited pattern.
- **R3 (`SHOULD`):** State a strong default with conditions under which documented deviation is acceptable.
- **R4 (`MAY`):** State an optional pattern if relevant.

## 4. Examples

### Good

```text
Minimal, language-neutral (for Core) or stack-idiomatic (for Stack) compliant example.
```

### Bad

```text
Minimal non-compliant example noting the exact violated rule(s), e.g., violates R1, R2.
```

## 5. Verification & Enforcement

- **Automated / CI:** Specify linter, static analyzer, schema/contract check, or config path under `configs/` (or `N/A — manual/AI review`).
- **Code Review / AI Check:** List concrete verification criteria a human reviewer or AI assistant must inspect.
- **Acceptance Criteria:**
  - **PASS:** State objective pass conditions covering every `MUST` / `MUST NOT` rule above.
  - **FAIL:** State concrete failure triggers that block PR approval or release.

## 6. References

- Related Standards: use relative Markdown links adjusted for document depth (example from `templates/`: [STD-ARCH-001](../standards/core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md)).
- Templates / Governance / External Specifications: relative links or authoritative RFC/OWASP URLs.
