---
id: SKL-008
name: database-migration-review
description: Reviews SQL DDL and schema migrations against Core DB standards and engine-specific safety rules for PostgreSQL, SQL Server, Oracle, and MySQL/MariaDB.
layer: stack
stacks:
  - postgresql
  - sqlserver
  - oracle
  - mysql
status: active
version: 1.0.0
standards_referenced:
  - STD-DB-001
  - STD-DB-002
  - STD-PG-001
  - STD-MSSQL-001
  - STD-ORA-001
  - STD-MYSQL-001
inputs:
  - SQL migration scripts, DDL diffs, or Flyway/Liquibase changesets
  - Target database engine (postgresql, sqlserver, oracle, or mysql)
outputs:
  - Migration safety report covering naming, constraints, zero-downtime compatibility, and engine lock hazards
triggers:
  - review database migration
  - audit SQL DDL
  - check zero-downtime migration
owner: data-architecture-guild
---

# SKL-008: Database Migration & Engine Safety Review

## 1. Objective

Audit SQL DDL and migration changesets against Core Database standards (`STD-DB-001`, `STD-DB-002`) and the exact target engine overlay (`STD-PG-001`, `STD-MSSQL-001`, `STD-ORA-001`, or `STD-MYSQL-001`).

## 2. Procedure

1. **Core Schema & Naming (`STD-DB-001`):** Verify lowercase `snake_case` names, explicit PK/FK/NOT NULL/CHECK constraints, deterministic prefixes (`pk_`, `fk_`, `uq_`, `ck_`, `ix_`), exact decimals for money, and UTC timestamps.
2. **Core Migration & Transaction Safety (`STD-DB-002`):** Reject edits to already-applied migrations; flag destructive/breaking DDL (`DROP`, `RENAME`, `NOT NULL` without Expand-and-Contract); require batched backfills and a documented rollback/forward-fix plan.
3. **Engine-Specific Checks (Apply ONLY the target engine):**
   - **PostgreSQL (`STD-PG-001`):** Verify `TIMESTAMPTZ`, `IDENTITY`, `JSONB`, `lock_timeout`/`statement_timeout`, `CREATE INDEX CONCURRENTLY`, and `NOT VALID` -> `VALIDATE` for constraints.
   - **SQL Server (`STD-MSSQL-001`):** Verify `DATETIMEOFFSET`/`DATETIME2`, `NVARCHAR`, schema prefixes (`dbo.`), `SET NOCOUNT ON` + `SET XACT_ABORT ON`, absence of `NOLOCK`, SARGable predicates, and `ONLINE = ON`.
   - **Oracle (`STD-ORA-001`):** Verify `VARCHAR2(n CHAR)`, **covering index on every Foreign Key** (prevent child-table deadlock), bind variables, `IS NULL` (not `= ''`), `DDL_LOCK_TIMEOUT`, and implicit DDL commit isolation.
   - **MySQL / MariaDB (`STD-MYSQL-001`):** Verify `ENGINE=InnoDB`, `utf8mb4`, strict SQL mode compatibility, narrow clustered PKs (no random `VARCHAR(36)` PKs), `ALGORITHM=INSTANT`/`INPLACE, LOCK=NONE`, and implicit DDL commit isolation.

## 3. Output Format

Return a structured **Migration Risk Summary** (`Safe` / `Requires Expand-and-Contract` / `Blocking Lock Risk`) followed by findings citing exact `STD-*` rules and safe replacement SQL.
