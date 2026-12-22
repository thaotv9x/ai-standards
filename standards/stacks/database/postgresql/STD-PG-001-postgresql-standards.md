---
id: STD-PG-001
title: PostgreSQL Schema, Data Types, and Safe Migration Standards
domain: database
layer: stack
stacks:
  - postgresql
status: active
version: 1.1.0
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

# STD-PG-001: PostgreSQL Schema, Data Types, and Safe Migration Standards

## 1. Purpose & Context

PostgreSQL has distinct lock-queue behaviors, MVCC characteristics, and idiomatic data types. This overlay defines PostgreSQL-specific schema and DDL migration rules so production schema changes remain non-blocking and data types stay safe and maintainable.

## 2. Scope & Version Applicability

- **Applies to:** All PostgreSQL operational databases, schemas, DDL scripts, and Flyway/Liquibase migrations.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../../VERSION-POLICY.md)):**
  - **Officially Supported (~5-year lifecycle):** **PostgreSQL 15, 16, 17, 18, and 19** (`19` released `2026-11-19`).
  - **Recommended Production Baseline:** **PostgreSQL 16, 17, or 18** (validate extensions, JDBC/client drivers, and managed-service readiness before promoting PostgreSQL 19 to production).
  - **End-of-Life (EOL):** **PostgreSQL 14** (EOL `2026-11-12`) and earlier.
- **Version-Sensitive Notes:** Native `uuidv7()` function is available in **PostgreSQL 18+** (use application-side UUIDv7 generation or vetted extensions on PostgreSQL 15–17); `MERGE` requires PostgreSQL `15+`.
- **Out of scope:** Specialized indexing, MVCC/deadlocks, backup/PITR, and PostgreSQL security ([STD-PG-002](STD-PG-002-postgresql-indexing-concurrency-ops.md)).

## 3. Rules

- **R1 (`MUST`):** Use `TIMESTAMPTZ` (`TIMESTAMP WITH TIME ZONE`) for all timestamps (adapting [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md) R5), `NUMERIC(p,s)` for monetary values (R6), and `BIGINT GENERATED ALWAYS AS IDENTITY` or `UUID` (v7) for surrogate keys—avoid legacy `SERIAL`/`BIGSERIAL` on new tables.
- **R2 (`MUST`):** Set explicit `SET lock_timeout = '3s';` and `SET statement_timeout = '30s';` at the beginning of production DDL migration scripts so blocked `ACCESS EXCLUSIVE` locks fail cleanly instead of queuing all live application queries behind the migration.
- **R3 (`MUST`):** Create and drop indexes on live production tables using `CREATE INDEX CONCURRENTLY` / `DROP INDEX CONCURRENTLY` (outside an explicit transaction block) to prevent blocking concurrent writes (adapting [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md) R7).
- **R4 (`MUST`):** Add `CHECK` or `FOREIGN KEY` constraints on populated production tables in two non-blocking steps: `ALTER TABLE ... ADD CONSTRAINT ... NOT VALID;` followed by `ALTER TABLE ... VALIDATE CONSTRAINT ...;` (which acquires `SHARE UPDATE EXCLUSIVE` instead of `ACCESS EXCLUSIVE`).
- **R5 (`MUST`):** Use `JSONB` (never `JSON`) when semi-structured columns are justified, and index queried paths appropriately; never store core relational entities inside untyped `JSONB` blobs.
- **R6 (`SHOULD`):** Prefer `TEXT` paired with an explicit `CHECK (char_length(col) <= N)` over arbitrary `VARCHAR(N)` lengths—modifying a `CHECK` constraint avoids full-table rewrites.
- **R7 (`SHOULD`):** Validate performance-sensitive queries and migration backfills with `EXPLAIN (ANALYZE, BUFFERS)` against realistic row counts before merge.

## 4. Examples

### Good

```sql
SET lock_timeout = '3s';
SET statement_timeout = '30s';

ALTER TABLE customer_orders
  ADD CONSTRAINT ck_customer_orders_total_non_neg
  CHECK (total_amount >= 0) NOT VALID;

ALTER TABLE customer_orders
  VALIDATE CONSTRAINT ck_customer_orders_total_non_neg;
```

```sql
-- Outside an explicit transaction block on a live table (R3)
CREATE INDEX CONCURRENTLY ix_customer_orders_customer_id
  ON customer_orders (customer_id);
```

### Bad

```sql
-- Violates R2 & R3: blocks all writes on a live table with unbounded lock wait
CREATE INDEX ix_customer_orders_status ON customer_orders (status);
```

## 5. Verification & Enforcement

- **Automated / CI:** SQLFluff (`--dialect postgres` with [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)); migration linter verifying `lock_timeout`, `CONCURRENTLY` on live index DDL, and `NOT VALID` -> `VALIDATE` for new constraints on existing tables; CI migration execution against a real PostgreSQL container.
- **Code Review / AI Check:** Inspect PostgreSQL DDL for `TIMESTAMPTZ`, `IDENTITY`, `JSONB`, `lock_timeout`, `CONCURRENTLY`, `NOT VALID`, and `<= 63` ASCII-byte identifiers.
- **Acceptance Criteria:**
  - **PASS:** All timestamps use `TIMESTAMPTZ`, money uses `NUMERIC`, new surrogate keys avoid `SERIAL` (R1); production DDL sets `lock_timeout` and `statement_timeout` (R2); live index DDL uses `CONCURRENTLY` (R3); new constraints on populated tables use `NOT VALID` + `VALIDATE` (R4); semi-structured columns use `JSONB` (R5).
  - **FAIL:** Any `TIMESTAMP` without time zone, `SERIAL` on new table, live `CREATE INDEX` without `CONCURRENTLY`, `JSON` instead of `JSONB`, or production `ALTER TABLE` lacking `lock_timeout`.

## 6. References

- Extends: [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md), [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md)
- Version Policy: [VERSION-POLICY.md](../../VERSION-POLICY.md)
- Related Stack Standards: [STD-PG-002](STD-PG-002-postgresql-indexing-concurrency-ops.md)
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
- Official Sources: [PostgreSQL Versioning Policy](https://www.postgresql.org/support/versioning/), [PostgreSQL CREATE INDEX Documentation](https://www.postgresql.org/docs/current/sql-createindex.html)
