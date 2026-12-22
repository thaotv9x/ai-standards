---
id: STD-PG-001
title: PostgreSQL Schema, Indexing, and Safe Migration Standards
domain: database
layer: stack
stacks:
  - postgresql
status: active
version: 1.0.0
severity: must
extends:
  - STD-DB-001
  - STD-DB-002
applies_to:
  - database
  - postgresql
  - sql
  - migrations
owner: data-architecture-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/database/.sqlfluff
---

# STD-PG-001: PostgreSQL Schema, Indexing, and Safe Migration Standards

## 1. Purpose & Context

PostgreSQL has specific locking behaviors, type ergonomics, and MVCC/index characteristics. This overlay defines PostgreSQL-specific rules so DDL migrations remain non-blocking and schemas leverage idiomatic PostgreSQL features safely.

## 2. Scope

- **Applies to:** All PostgreSQL (v14+) databases, schemas, queries, and Flyway/Liquibase migrations.
- **Out of scope:** Universal naming and expand-and-contract workflow (`STD-DB-001`, `STD-DB-002`).

## 3. Rules

- **R1 (`MUST`):** Use `TIMESTAMPTZ` (`TIMESTAMP WITH TIME ZONE`) for all timestamps (`STD-DB-001 R5`), `NUMERIC(p,s)` for monetary values, and `BIGINT GENERATED ALWAYS AS IDENTITY` (or `UUID` v7) for surrogate keys—avoid legacy `SERIAL`/`BIGSERIAL` on new tables.
- **R2 (`MUST`):** Set explicit `SET lock_timeout = '3s';` and `SET statement_timeout = '30s';` at the start of production DDL migration scripts so blocked DDL fails safely rather than queuing all application traffic behind an `ACCESS EXCLUSIVE` lock.
- **R3 (`MUST`):** Create and drop indexes on live production tables using `CREATE INDEX CONCURRENTLY` / `DROP INDEX CONCURRENTLY` (outside an explicit transaction block) to avoid blocking writes (`STD-DB-002 R7`).
- **R4 (`MUST`):** Add `CHECK` or `FOREIGN KEY` constraints on large existing tables in two non-blocking steps: `ADD CONSTRAINT ... NOT VALID;` followed by `ALTER TABLE ... VALIDATE CONSTRAINT ...;` (which takes `SHARE UPDATE EXCLUSIVE` instead of `ACCESS EXCLUSIVE`).
- **R5 (`MUST`):** Use `JSONB` (never `JSON`) when semi-structured columns are genuinely required, and index queried paths with GIN indexes; do not store core relational entities inside `JSONB` blobs.
- **R6 (`SHOULD`):** Prefer `TEXT` with explicit `CHECK (char_length(col) <= N)` over arbitrary `VARCHAR(N)` lengths—changing a `CHECK` constraint is cheaper than altering column types.
- **R7 (`SHOULD`):** Validate performance-sensitive queries with `EXPLAIN (ANALYZE, BUFFERS)` against realistic row volumes before merging.

## 4. Examples

### Good

```sql
SET lock_timeout = '3s';

ALTER TABLE customer_orders
  ADD CONSTRAINT ck_customer_orders_total_non_negative
  CHECK (total_amount >= 0) NOT VALID;

ALTER TABLE customer_orders
  VALIDATE CONSTRAINT ck_customer_orders_total_non_negative;
```

### Bad

```sql
-- Blocks all reads/writes on a busy table without lock_timeout (violates R2, R3)
CREATE INDEX ix_customer_orders_status ON customer_orders (status);
```

## 5. Verification & Enforcement

- **Automated / CI:** SQLFluff with `dialect = postgres` (`configs/database/.sqlfluff`); migration linter checking for `CONCURRENTLY`, `NOT VALID`, and `lock_timeout`.
- **Code Review / AI Check:** Inspect PostgreSQL DDL for `TIMESTAMPTZ`, `IDENTITY`, `JSONB`, `CONCURRENTLY`, `NOT VALID`, and missing `lock_timeout`.

## 6. References

- Extends: `STD-DB-001`, `STD-DB-002`
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
