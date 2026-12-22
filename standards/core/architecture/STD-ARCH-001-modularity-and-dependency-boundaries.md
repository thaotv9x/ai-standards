---
id: STD-ARCH-001
title: Modularity and Dependency Boundaries
domain: architecture
layer: core
stacks:
  - all
status: active
version: 1.0.0
severity: must
extends: []
applies_to:
  - architecture
  - modularity
  - clean-architecture
owner: architecture-guild
last_reviewed: 2026-12-22
---

# STD-ARCH-001: Modularity and Dependency Boundaries

## 1. Purpose & Context

Clear module boundaries and strict dependency direction prevent tightly coupled "big ball of mud" systems, isolate business logic from framework churn, and make codebases easier for both engineers and AI tools to reason about safely.

## 2. Scope

- **Applies to:** All application services, frontend apps, shared libraries, and game/client architectures.
- **Out of scope:** Throwaway prototypes and one-off scripts explicitly excluded from production deployment.

## 3. Rules

- **R1 (`MUST`):** Separate core domain/business logic from delivery mechanisms (HTTP controllers, UI views, CLI) and infrastructure details (database drivers, third-party SDKs, filesystem).
- **R2 (`MUST`):** Enforce unidirectional dependencies across layers and modules. Cyclic dependencies between modules or packages are strictly prohibited.
- **R3 (`MUST`):** Communicate across module boundaries only through explicit public contracts (interfaces, DTOs, domain events, or public API facades)—never by reaching into another module's internal implementation or database tables directly.
- **R4 (`MUST NOT`):** Leak persistence entities, ORM proxies, or external vendor DTOs directly across public API or UI boundaries; map explicitly at boundaries.
- **R5 (`SHOULD`):** Organize code by business capability/feature (vertical slices or bounded contexts) rather than solely by technical layer once an application grows beyond trivial size.
- **R6 (`SHOULD`):** Record significant architectural boundary or cross-cutting decisions in an ADR (`templates/adr-template.md`) before implementation.

## 4. Examples

### Good

```text
API / UI Layer  -->  Application / Use-Case Layer  -->  Domain Model
                           |
                           v (depends on abstraction / port)
                  Infrastructure Adapters (DB, HTTP clients, Message Queue)
```

### Bad

```text
Controller directly executes raw SQL queries, mutates ORM entities,
and imports internal helper classes from another feature module. (violates R1, R3, R4)
```

## 5. Verification & Enforcement

- **Automated / CI:** Architecture fitness tests or module boundary linters where supported by the stack (e.g., ArchUnit for Java, ESLint boundary rules for Angular, Assembly Definitions for Unity).
- **Code Review / AI Check:** Inspect imports/dependencies for layer inversions, cross-module internal access, and cyclic references.

## 6. References

- Related Standards: `STD-ARCH-002`, `STD-CODE-001`, `STD-API-001`
- Templates: `templates/adr-template.md`, `templates/tech-spec-template.md`
