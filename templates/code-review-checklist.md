# Code Review Checklist

Use this checklist for both **human code reviews** and **AI-assisted review passes**. Tag findings with `[blocking]`, `[suggestion]`, or `[nit]` and cite the exact Standard ID and rule (e.g., `STD-SEC-002 R1`).

## 1. Scope, Git Hygiene & CI/CD (`STD-SE-001`, `STD-SE-002`, `STD-SE-003`)
- [ ] PR title follows approved Conventional Commit types (`db` used as scope, e.g., `feat(db): ...`) and branch naming complies (`STD-SE-001 R2, R3`).
- [ ] No unrelated formatting churn, dead code, local IDE files, or unapproved > 5 MB binaries (`STD-SE-001 R4`).
- [ ] PR explains *what*, *why*, *how verified*, and any breaking/migration impact; AI-assisted diffs verified by author (`STD-SE-002 R2, R3`).
- [ ] Lockfiles updated and enforced frozen in CI; no floating `:latest` prod base images or unpinned third-party pipeline steps (`STD-SE-003 R2, R6`).

## 2. Architecture, Reliability & Observability (`STD-ARCH-001`, `STD-ARCH-002`)
- [ ] Layer and module dependency directions are unidirectional with zero cyclic imports or cross-module internal access (`STD-ARCH-001 R1–R3`).
- [ ] Persistence entities and external vendor models do not leak directly into public API or UI contracts (`STD-ARCH-001 R4`).
- [ ] Outbound network/DB calls define explicit timeout budgets and bounded idempotent retry policies (`STD-ARCH-002 R1, R4`).
- [ ] Structured logs include trace/correlation IDs; liveness probes do not query external DBs/downstream services and health endpoints disclose no sensitive internals (`STD-ARCH-002 R2, R3, R5`).

## 3. Code Quality & Error Handling (`STD-CODE-001`, `STD-CODE-002`)
- [ ] Names are domain-aligned; magic numbers/strings extracted to constants/enums; complexity stays bounded (<= 50 lines, <= 3 nesting, cyclomatic complexity <= 12) (`STD-CODE-001 R1, R3, R5`).
- [ ] Boundary inputs are validated; no swallowed errors or empty catch blocks; external resources release deterministically (`STD-CODE-002 R1, R2, R5`).
- [ ] User-facing error responses expose zero stack traces/SQL/internal paths; internal structured error logs redact all secrets and PII (`STD-CODE-002 R4`, `STD-SEC-001 R4`, `STD-SEC-003 R4`).

## 4. Database & Migrations (`STD-DB-001`, `STD-DB-002`) *(if applicable)*
- [ ] Identifiers are lowercase ASCII `snake_case` <= 63 bytes with deterministic `pk_`/`fk_`/`uq_`/`ck_`/`ix_` prefixes (`STD-DB-001 R1, R4`).
- [ ] Constraints (`PK`, `FK`, `NOT NULL`, `CHECK`), exact fixed-point decimals for money, and timezone-aware UTC timestamps enforced in DDL (`STD-DB-001 R2–R6`).
- [ ] Migration is immutable, forward-only, uses Expand-and-Contract for breaking changes, includes recovery/rollback plan, keeps transactions free of external I/O, and batches large backfills (`STD-DB-002 R1–R6`).

## 5. API Contracts (`STD-API-001`, `STD-API-002`) *(if applicable)*
- [ ] OpenAPI spec is updated and matches implementation; URIs, HTTP status codes, canonical bounded pagination, and full `Idempotency-Key` semantics (replay/`409`/concurrency/TTL) comply (`STD-API-001 R1–R5`).
- [ ] All 4xx/5xx errors return RFC 9457 (`application/problem+json`) with stable `UPPER_SNAKE_CASE` `code` and `traceId`; zero `200 OK` error envelopes (`STD-API-002 R1–R3`).
- [ ] Changes within a major version are backward-compatible; deprecations emit RFC 9745 `Deprecation` + RFC 8594 `Sunset` headers (`STD-API-002 R5, R6`).

## 6. Security, Privacy & Audit Logging (`STD-SEC-001`, `STD-SEC-002`, `STD-SEC-003`)
- [ ] Zero hardcoded secrets, tokens, or privileged credentials (especially in client/frontend bundles) (`STD-SEC-001 R1–R3`).
- [ ] Server-side default-deny AuthZ + object ownership (IDOR), input validation, parameterized queries, JWT `alg`/claim validation, secure session cookies, SSRF allowlists, and verified dependency provenance (`STD-SEC-002 R1–R7`).
- [ ] `Confidential`/`Restricted` (PII) fields classified, minimized, encrypted at rest/in transit, masked in logs/UI, governed by retention/deletion policy, and sensitive actions emit tamper-evident audit records (`STD-SEC-003 R1–R7`).

## 7. Testing (`STD-TEST-001`, `STD-TEST-002`)
- [ ] Meaningful behavior tests cover happy paths, boundary cases, and unauthorized/error paths; bugfix PRs include a reproducing regression test (`STD-TEST-001 R1–R4`).
- [ ] Tests are deterministic, isolated, fast, free of real production PII, fixed wall-clock sleeps, and live external internet calls (`STD-TEST-002 R1–R6`).
- [ ] Zero unexplained skipped/disabled tests (`STD-TEST-001 R5`).
