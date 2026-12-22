---
id: SKL-008
name: database-migration-review
description: Reviews SQL DDL, migrations, indexing, concurrency, procedures, backup, and DB security across PostgreSQL, MySQL/MariaDB, SQL Server, and Oracle Database.
layer: stack
stacks:
  - postgresql
  - sqlserver
  - oracle
  - mysql
status: active
version: 1.1.0
standards_referenced:
  - STD-DB-001
  - STD-DB-002
  - STD-PG-001
  - STD-PG-002
  - STD-MYSQL-001
  - STD-MYSQL-002
  - STD-MSSQL-001
  - STD-MSSQL-002
  - STD-ORA-001
  - STD-ORA-002
  - STD-SEC-003
inputs:
  - SQL migration scripts, DDL/DML diffs, stored procedures/PL/SQL, or execution plans
  - Exact target database engine and version (postgresql, mysql, mariadb, sqlserver, or oracle)
outputs:
  - Migration & engine safety report covering schema, zero-downtime compatibility, indexing, concurrency/lock hazards, and DB security
triggers:
  - review database migration
  - audit SQL DDL
  - check zero-downtime migration
owner: data-architecture-guild
---

# SKL-008: Database Migration & Engine Safety Review

## 1. Objective

Audit SQL migrations, indexes, procedural SQL, and operational DB changes against Core Database standards (`STD-DB-001..002`) and the exact target engine overlays (`STD-PG/MYSQL/MSSQL/ORA-001..002`).

## 2. Applicability & Prerequisites

- **Primary Agents:** `AGT-008` (`code-reviewer`), `AGT-005` (`database-engineer` self-check), `AGT-006` (`security-reviewer` for DB privilege/PII/audit checks).
- **Engine Rule:** Apply ONLY the rules for the declared target engine; never conflate MySQL and MariaDB, and verify version compatibility against `standards/stacks/VERSION-POLICY.md`.

## 3. Procedure

1. **Core Schema & Migrations (`STD-DB-001..002`):** Verify lowercase ASCII `snake_case` `<= 63` bytes, deterministic `pk_`/`fk_`/`uq_`/`ck_`/`ix_` prefixes, exact decimals for money, UTC timezone-aware timestamps, immutable forward-only scripts, Expand-and-Contract for breaking changes, bounded backfill batches, and documented rollback/forward-fix plan.
2. **Engine-Specific Checks (Target Engine Only):**
   - **PostgreSQL (`STD-PG-001..002`):** `TIMESTAMPTZ`, `IDENTITY`, `JSONB`, `lock_timeout`/`statement_timeout`, `CONCURRENTLY`, `NOT VALID`->`VALIDATE`, B-tree/GIN/GiST/BRIN/partial indexes, `idle_in_transaction_session_timeout`, autovacuum, WAL PITR, `scram-sha-256`/TLS/RLS.
   - **MySQL / MariaDB (`STD-MYSQL-001..002`):** `InnoDB`, `utf8mb4` + engine-matched collation (`utf8mb4_0900_ai_ci` MySQL 8.4/9.7 vs. `utf8mb4_uca1400_ai_ci`/`utf8mb4_unicode_ci` MariaDB), strict SQL mode, narrow clustered PK, `ALGORITHM`/`LOCK`, implicit DDL commit, leftmost-prefix & engine-valid JSON generated-column indexing, gap-lock/deadlock handling, durability (`1`/`1`/`ROW`), TLS & least privilege.
   - **SQL Server (`STD-MSSQL-001..002`):** `DATETIME2`/`DATETIMEOFFSET`, `DECIMAL`, `NVARCHAR`, schema prefix (`dbo.`), `SET NOCOUNT ON` + `SET XACT_ABORT ON`, ban `NOLOCK` -> RCSI, SARGable predicates, edition-aware `ONLINE = ON`, `INCLUDE`/filtered indexes, Query Store, `TRY...CATCH`/`XACT_STATE()`/`THROW`, ban `sp_`, `FULL` recovery/TDE/non-`db_owner`.
   - **Oracle (`STD-ORA-001..002`):** `VARCHAR2(n CHAR)`, **mandatory FK index**, bind variables, `IS NULL` (never `= ''`), `DDL_LOCK_TIMEOUT`, implicit DDL commit, ban OLTP bitmap indexes, `LOCAL` partition indexes, packaged PL/SQL + `BULK COLLECT LIMIT`/`FORALL` + ban `WHEN OTHERS THEN NULL`, RMAN PITR, TDE/Unified Auditing & no `DBA`/`ANY` grants.
3. **SQLFluff Dialect Check:** Confirm dialect-appropriate linting (`configs/database/.sqlfluff` + `--dialect <postgres|mysql|tsql|oracle>` / `configs/database/dialects/*.sqlfluff`).

## 4. Output Contract

Return **Migration Risk Verdict** (`Safe` / `Requires Expand-and-Contract` / `Blocking Lock/Security Risk`) + severity-tagged findings citing exact `STD-* Rn` rules and safe replacement SQL.

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** PostgreSQL Expand-and-Contract migration with `SET lock_timeout = '3s'`, `TIMESTAMPTZ`, `CONCURRENTLY`, and rollback note -> `Safe`.
- **Negative scenario:** Oracle migration creating a `FOREIGN KEY` without a covering index and a `BITMAP INDEX` on an OLTP table -> `Blocking Lock/Security Risk` citing `STD-ORA-001 R2` and `STD-ORA-002 R1`.
