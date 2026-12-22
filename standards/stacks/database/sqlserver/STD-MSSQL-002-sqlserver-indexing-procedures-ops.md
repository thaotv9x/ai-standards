---
id: STD-MSSQL-002
title: SQL Server Indexing, T-SQL Procedures, Concurrency, Backup, and Security
domain: database
layer: stack
stacks:
  - sqlserver
status: active
version: 1.0.0
severity: must
extends:
  - STD-DB-001
  - STD-DB-002
  - STD-ARCH-002
  - STD-SEC-002
  - STD-SEC-003
applies_to:
  - database
  - sqlserver
  - tsql
  - indexing
  - operations
  - security
owner: data-architecture-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/database/.sqlfluff
---

# STD-MSSQL-002: SQL Server Indexing, T-SQL Procedures, Concurrency, Backup, and Security

## 1. Purpose & Context

SQL Server query stability and operational resilience depend on disciplined clustered/nonclustered index design, Query Store observability, safe T-SQL `TRY...CATCH` transaction handling, tested recovery chains, and edition-aware encryption/permissions. This overlay covers SQL Server indexing, procedural T-SQL, concurrency, backup/recovery, and security.

## 2. Scope & Version Applicability

- **Applies to:** All Microsoft SQL Server and Azure SQL operational databases, indexes, stored procedures, and views.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../../VERSION-POLICY.md)):**
  - **Recommended Production Baseline:** **SQL Server 2022** (Mainstream to `2028-01-12`, Extended to `2033-01-12`) and **Azure SQL**.
  - **Newer Mainstream:** **SQL Server 2025** (Mainstream to `2031-01-07`, Extended to `2036-01-07` — verify drivers/HA first).
  - **Legacy / Extended Support Only:** **SQL Server 2019** (Extended Support to `2030-01-08`).
- **Version & Edition-Sensitive Notes:** Query Store is **enabled by default** on new databases in **SQL Server 2022+** (must be enabled explicitly on 2019); Parameter Sensitive Plan (PSP) optimization requires **SQL Server 2022+** (compatibility level `160+`); TDE is supported on Standard (`2019+`), Enterprise, and Azure SQL; online index rebuilds require **Enterprise Edition** or Azure SQL.
- **Out of scope:** Base data types, `NOLOCK` ban, and migration basics ([STD-MSSQL-001](STD-MSSQL-001-sqlserver-standards.md)).

## 3. Rules

- **R1 (`MUST`):** Design **clustered and nonclustered indexes** intentionally:
  - Define one narrow, static clustered index per OLTP table (`STD-MSSQL-001 R7`).
  - Use `INCLUDE (...)` non-key covering columns to eliminate expensive key lookups without widening index key trees, and use **filtered indexes** (`WHERE is_active = 1`) for sparse subsets.
  - Keep statistics current and avoid creating overlapping/duplicate nonclustered indexes.
- **R2 (`MUST`):** Enable **Query Store** (`READ_WRITE` mode with bounded storage) on all production databases to monitor plan regressions, identify top resource-consuming queries, and detect **parameter sniffing** issues. Address severe skew using Parameter Sensitive Plan (PSP) optimization (`2022+`), `OPTIMIZE FOR`, or targeted `OPTION (RECOMPILE)` on reporting procedures—never apply blanket `RECOMPILE` to high-frequency OLTP queries.
- **R3 (`MUST`):** Wrap every multi-statement transactional stored procedure in `BEGIN TRY ... END TRY BEGIN CATCH ... END CATCH` checking `XACT_STATE()` (`-1` or `1` -> `ROLLBACK TRANSACTION`), then re-raise errors with `THROW;` (never legacy `RAISERROR` swallowing original line/error numbers) (adapting [STD-CODE-002](../../../core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) R2 and [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md) R5).
- **R4 (`MUST`):** Enforce procedural T-SQL and view hygiene:
  - Never prefix user stored procedures with `sp_` (reserved for `master` system procedures; causes extra lookup overhead).
  - Avoid deeply nested views (views querying views > 2 levels deep) and scalar UDFs inside large `SELECT`/`WHERE` clauses (unless verified inlineable on `2019+` compatibility level `150+`).
- **R5 (`MUST`):** Mitigate **locking and deadlocks** by enabling RCSI (`STD-MSSQL-001 R4`), updating tables in deterministic key order, keeping transactions short, setting bounded `LOCK_TIMEOUT` where contention is high, and capturing deadlock graphs via Extended Events (`system_health`).
- **R6 (`MUST`):** Run production OLTP databases in `FULL` recovery model with automated **Full + Differential + Transaction Log backup chains** supporting **Point-in-Time Recovery (PITR)**, run `DBCC CHECKDB` integrity checks regularly, and perform documented restore drills into isolated environments at least quarterly.
- **R7 (`MUST`):** Enforce SQL Server **encryption, auditing, and least-privilege permissions** (adapting [STD-SEC-002](../../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R1, R4 and [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R3, R6, R7):
  - Enable **Transparent Data Encryption (TDE)** (Standard `2019+`/Enterprise/Azure SQL) for `Confidential`/`Restricted` databases and consider **Always Encrypted** for high-risk PII columns; enforce encrypted TDS connections (`Encrypt=Mandatory`/`Strict`).
  - Never connect application services using `sa`, `sysadmin`, or `db_owner`; grant least-privilege schema `SELECT`/`INSERT`/`UPDATE`/`DELETE`/`EXECUTE` permissions only, and enable SQL Server Audit for privileged/DDL/PII access.

## 4. Examples

### Good

```sql
CREATE PROCEDURE dbo.usp_cancel_order
  @order_id BIGINT
AS
BEGIN
  SET NOCOUNT ON;
  SET XACT_ABORT ON;

  BEGIN TRY
    BEGIN TRANSACTION;
      UPDATE dbo.customer_orders
      SET status = N'CANCELLED', updated_at = SYSUTCDATETIME()
      WHERE id = @order_id AND status = N'PENDING';
    COMMIT TRANSACTION;
  END TRY
  BEGIN CATCH
    IF XACT_STATE() <> 0
      ROLLBACK TRANSACTION;
    THROW;
  END CATCH;
END;
```

```sql
CREATE NONCLUSTERED INDEX ix_customer_orders_pending
  ON dbo.customer_orders (created_at)
  INCLUDE (customer_id, total_amount)
  WHERE status = N'PENDING';
```

### Bad

```sql
-- Violates R3 (no TRY/CATCH or XACT_STATE check) & R4 (reserved sp_ prefix)
CREATE PROCEDURE dbo.sp_cancel_order @id BIGINT AS
BEGIN TRAN
  UPDATE dbo.customer_orders SET status = 'CANCELLED' WHERE id = @id;
COMMIT;
```

## 5. Verification & Enforcement

- **Automated / CI:** Static SQL checks rejecting `sp_` user procedures, missing `TRY...CATCH`/`XACT_STATE()` in transactional procedures, and `db_owner`/`sa` references; production config checks verifying Query Store, RCSI, `FULL` recovery model, TDE, TLS encryption, and SQL Audit; scheduled PITR restore and `DBCC CHECKDB` verification.
- **Code Review / AI Check:** Inspect execution plans for key lookups/table scans, index `INCLUDE`/filtered design, parameter sniffing mitigations, nested views, and least-privilege grants.
- **Acceptance Criteria:**
  - **PASS:** Indexes use covering `INCLUDE`/filtered clauses appropriately without redundancy (R1); Query Store is enabled in production (R2); transactional procedures use `TRY...CATCH` + `XACT_STATE()` + `THROW` (R3); zero `sp_` user procedures or deeply nested views (R4); deadlock capture and deterministic lock order applied (R5); `FULL` recovery + PITR restore drills + `DBCC CHECKDB` verified (R6); TDE, encrypted connections, SQL Audit, and non-`db_owner` app logins enforced (R7).
  - **FAIL:** Application connecting as `sa`/`db_owner`, missing `XACT_STATE()` rollback in transactional procedure, `sp_` prefix on custom procedure, disabled Query Store/TDE on `Confidential`/`Restricted` prod DB, or untested PITR backups.

## 6. References

- Extends: [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md), [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md), [STD-ARCH-002](../../../core/architecture/STD-ARCH-002-reliability-and-observability.md), [STD-SEC-002](../../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md)
- Version Policy: [VERSION-POLICY.md](../../VERSION-POLICY.md)
- Related Stack Standards: [STD-MSSQL-001](STD-MSSQL-001-sqlserver-standards.md)
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
- Official Sources: [SQL Server Query Store](https://learn.microsoft.com/en-us/sql/relational-databases/performance/monitoring-performance-by-using-the-query-store), [SQL Server Index Design Guide](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-index-design-guide), [SQL Server TDE](https://learn.microsoft.com/en-us/sql/relational-databases/security/encryption/transparent-data-encryption), [SQL Server 2022 Lifecycle](https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2022)
