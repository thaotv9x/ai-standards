---
id: STD-ARCH-001
title: Modularity and Dependency Boundaries
domain: architecture
layer: core
stacks:
  - all
status: active
version: 1.1.0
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

Clear module boundaries and strict unidirectional dependencies prevent tightly coupled "big ball of mud" systems, isolate business logic from framework churn, and make codebases safer for both human engineers and AI assistants to modify.

## 2. Scope

- **Applies to:** All application services, web/client applications, shared libraries, and modular domain packages.
- **Out of scope:** Throwaway prototypes and one-off scripts explicitly excluded from production deployment.

## 3. Rules

- **R1 (`MUST`):** Separate core domain/business logic from delivery mechanisms (HTTP handlers, UI views, CLI adapters) and infrastructure details (database drivers, third-party SDKs, filesystem, message brokers).
- **R2 (`MUST`):** Enforce unidirectional dependencies across layers and feature modules. Cyclic dependencies between modules or packages are prohibited.
- **R3 (`MUST`):** Communicate across module boundaries exclusively through explicit public contracts (interfaces, DTOs, domain events, or public facades)—never by importing another module's internal implementation or querying another bounded context's private database tables directly.
- **R4 (`MUST NOT`):** Leak persistence entities, ORM proxies, or external vendor DTOs directly across public API or UI boundaries; map explicitly at module boundaries.
- **R5 (`SHOULD`):** Organize code by business capability/feature (vertical slices or bounded contexts) once an application spans three or more distinct business capabilities, rather than grouping solely by technical layer.
- **R6 (`SHOULD`):** Record significant architectural boundary or cross-cutting trade-off decisions in an ADR ([templates/adr-template.md](../../../templates/adr-template.md)) before implementation.

## 4. Examples

### Good

```text
Delivery / UI Layer  -->  Application / Use-Case Layer  -->  Domain Model
                                 |
                                 v (depends on abstraction / port)
                        Infrastructure Adapters (DB, HTTP clients, Message Queue)
```

### Bad

```text
Request handler directly executes raw SQL queries, mutates persistence entities,
and imports internal helper internals from another feature module. # Violates R1, R3, R4
```

## 5. Verification & Enforcement

- **Automated / CI:** Automated architecture fitness tests or module-boundary lint rules appropriate to the target stack (e.g., dependency-direction checks, package visibility guards, cyclic-import detection).
- **Code Review / AI Check:** Inspect import graphs and module edges for layer inversions, cyclic references, cross-module internal access, and leaked persistence/vendor models.
- **Acceptance Criteria:**
  - **PASS:** Core business logic has zero direct dependencies on delivery/infrastructure drivers (R1); module dependency graph is acyclic and unidirectional (R2); cross-module calls use public contracts only (R3); public APIs/UI boundaries expose explicit DTOs rather than persistence or third-party models (R4).
  - **FAIL:** Any cyclic dependency between modules, direct persistence entity exposure on public APIs, or cross-module access into internal implementation/private tables.

## 6. References

- Related Standards: [STD-ARCH-002](STD-ARCH-002-reliability-and-observability.md), [STD-CODE-001](../coding/STD-CODE-001-naming-readability-and-complexity.md), [STD-API-001](../api/STD-API-001-rest-design-and-versioning.md)
- Templates: [templates/adr-template.md](../../../templates/adr-template.md), [templates/tech-spec-template.md](../../../templates/tech-spec-template.md)
