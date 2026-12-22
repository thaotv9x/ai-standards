# Code Review Checklist

Use this checklist for both **human code reviews** and **AI-assisted review passes**. Tag findings with `[blocking]`, `[suggestion]`, or `[nit]` and cite the Standard ID (e.g., `STD-SEC-002 R1`).

## 1. Scope & Hygiene (`STD-SE-001`, `STD-SE-002`)
- [ ] PR title follows Conventional Commits and scope is cohesive.
- [ ] No unrelated formatting churn, dead code, debug prints, or local IDE/build files.
- [ ] PR explains *why*, *how verified*, and any breaking/migration impact.

## 2. Architecture & Modularity (`STD-ARCH-001`, `STD-ARCH-002`)
- [ ] Layer and module dependency directions are preserved (no cyclic imports or cross-module internal access).
- [ ] Persistence/external models do not leak directly into public API or UI contracts.
- [ ] Outbound network/DB calls define explicit timeouts and safe idempotent retry policies.
- [ ] Structured logs include trace/correlation context and exclude secrets/PII.

## 3. Code Quality & Error Handling (`STD-CODE-001`, `STD-CODE-002`)
- [ ] Names are domain-aligned; magic numbers/strings extracted to constants/enums.
- [ ] Functions are small, low-nesting, and easy to follow.
- [ ] Boundary inputs are validated; no swallowed exceptions or empty `catch` blocks.
- [ ] External resources (streams, connections, handles) are released deterministically.

## 4. Database & Migrations (`STD-DB-001`, `STD-DB-002`) *(if applicable)*
- [ ] Naming follows `snake_case` and standard `pk_`/`fk_`/`uq_`/`ck_`/`ix_` prefixes.
- [ ] Constraints (`NOT NULL`, FK, PK, exact decimal for money, UTC timestamps) enforced in DDL.
- [ ] Migration is forward-only, does not edit historical migrations, and uses expand-and-contract for breaking changes.
- [ ] Transactions stay short with no external I/O inside transaction blocks; bulk backfills are batched.

## 5. API Contracts (`STD-API-001`, `STD-API-002`) *(if applicable)*
- [ ] OpenAPI spec is updated and matches implementation.
- [ ] HTTP methods, status codes, pagination bounds, and idempotency keys follow contract.
- [ ] Errors return RFC 9457 (`application/problem+json`) with stable `code` and no leaked stack traces.
- [ ] Changes within the same major version are backward-compatible.

## 6. Security (`STD-SEC-001`, `STD-SEC-002`)
- [ ] Zero hardcoded secrets, tokens, or privileged credentials (especially in client/frontend code).
- [ ] Server-side authentication, authorization (RBAC/ABAC + object ownership), and input validation enforced.
- [ ] Queries are parameterized; outputs properly encoded; new dependencies verified for provenance and CVEs.

## 7. Testing (`STD-TEST-001`, `STD-TEST-002`)
- [ ] Meaningful behavior tests cover happy paths, edge cases, and unauthorized/error paths.
- [ ] Bugfix PRs include a reproducing regression test.
- [ ] Tests are deterministic, isolated, fast, free of real PII, and free of arbitrary sleeps or live internet calls.
- [ ] No unexplained skipped/disabled tests.
