---
id: STD-MSSQL-001
title: SQL Server Schema, T-SQL, and Safe Migration Standards
domain: database
layer: stack
stacks:
  - sqlserver
status: active
version: 1.1.0
severity: must
extends:
  - STD-DB-001
  - STD-DB-002
applies_to:
  - database
  - sqlserver
  - tsql
  - migrations
owner: data-architecture-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/database/.sqlfluff
---

# STD-MSSQL-001: SQL Server Schema, T-SQL, and Safe Migration Standards

## 1. Purpose & Context

Microsoft SQL Server exhibits distinct locking behavior, implicit type-conversion index scans, edition-gated DDL capabilities, and T-SQL transaction error semantics. This overlay defines verifiable SQL Server schema, T-SQL, and migration defaults.

## 2. Scope & Version Applicability

- **Applies to:** All Microsoft SQL Server and Azure SQL databases, T-SQL scripts, stored procedures, and migrations.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../../VERSION-POLICY.md)):**
  - **Recommended Production Baseline:** **SQL Server 2022** (Mainstream until `2028-01-12`, Extended until `2033-01-12`) and **Azure SQL Database / Managed Instance**.
  - **Newer Mainstream:** **SQL Server 2025** (Mainstream until `2031-01-07`, Extended until `2036-01-07` — validate drivers and HA tooling prior to production adoption).
  - **Legacy / Extended Support Only:** **SQL Server 2019** (Mainstream ended `2025-02-28`; Extended Support ends `2030-01-08` — security fixes only).
- **Edition-Sensitive Notes:** `WITH (ONLINE = ON)` index creation/rebuilds require **Enterprise Edition** or Azure SQL (Standard Edition acquires blocking locks and requires maintenance windows or Expand-and-Contract scheduling).
- **Out of scope:** Advanced indexing, Query Store, `TRY...CATCH`, backup/recovery, and TDE/RBAC ([STD-MSSQL-002](STD-MSSQL-002-sqlserver-indexing-procedures-ops.md)).

## 3. Rules

- **R1 (`MUST`):** Use `DATETIMEOFFSET(3)` or UTC `DATETIME2(3)` (never legacy `DATETIME`/`SMALLDATETIME`), `DECIMAL(p,s)` (never `MONEY`/`FLOAT`), and `NVARCHAR(n)` for Unicode text (never deprecated `TEXT`/`NTEXT`/`IMAGE`) (adapting [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md) R5, R6).
- **R2 (`MUST`):** Always schema-qualify object references (e.g., `dbo.customer_orders`) in DDL, views, procedures, and queries to prevent plan-cache pollution and ambiguous schema resolution.
- **R3 (`MUST`):** Begin every stored procedure and multi-statement transactional T-SQL script with `SET NOCOUNT ON;` and `SET XACT_ABORT ON;` so runtime errors reliably abort and roll back open transactions.
- **R4 (`MUST NOT`):** Use `WITH (NOLOCK)` or `READ UNCOMMITTED` as a performance shortcut—it permits dirty, phantom, and skipped reads. Enable **Read Committed Snapshot Isolation (RCSI)** at the database level instead.
- **R5 (`MUST`):** Write SARGable predicates matching exact column data types (avoid wrapping indexed columns in functions such as `YEAR(created_at) = 2026` or comparing `VARCHAR` parameters to `NVARCHAR` columns, which causes implicit-conversion index scans).
- **R6 (`SHOULD`):** Use `WITH (ONLINE = ON, WAIT_AT_LOW_PRIORITY (...))` when creating or rebuilding indexes on busy production tables on **Enterprise Edition / Azure SQL** (adapting [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md) R7); on Standard Edition, schedule index DDL within controlled windows.
- **R7 (`SHOULD`):** Choose a narrow, static, ever-increasing clustered primary key (`BIGINT IDENTITY` or sequential key) rather than random `UNIQUEIDENTIFIER` (`NEWID()`) to prevent severe page splits and index fragmentation.

## 4. Examples

### Good

```sql
CREATE PROCEDURE dbo.usp_get_recent_orders
  @customer_id BIGINT,
  @since_utc   DATETIME2(3)
AS
BEGIN
  SET NOCOUNT ON;
  SET XACT_ABORT ON;

  SELECT o.id, o.total_amount, o.status, o.created_at
  FROM dbo.customer_orders AS o
  WHERE o.customer_id = @customer_id
    AND o.created_at >= @since_utc;
END;
```

### Bad

```sql
-- Violates R2 (unqualified table), R4 (NOLOCK dirty reads), R5 (non-SARGable function on indexed column)
SELECT * FROM customer_orders WITH (NOLOCK)
WHERE YEAR(created_at) = 2026;
```

## 5. Verification & Enforcement

- **Automated / CI:** SQLFluff (`--dialect tsql` with [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)); static checks rejecting `NOLOCK`, `READ UNCOMMITTED`, legacy `DATETIME`/`MONEY`/`TEXT`, and unqualified table references; CI migration tests against a real SQL Server container.
- **Code Review / AI Check:** Verify `SET XACT_ABORT ON`, `SET NOCOUNT ON`, SARGable predicates, RCSI compatibility, edition-appropriate `ONLINE = ON` usage, and clustered key width.
- **Acceptance Criteria:**
  - **PASS:** Types use `DATETIME2`/`DATETIMEOFFSET`, `DECIMAL`, `NVARCHAR` (R1); all object references are schema-qualified (R2); procedures/scripts set `NOCOUNT ON` and `XACT_ABORT ON` (R3); zero `NOLOCK` hints in OLTP queries (R4); filter predicates are SARGable with matching types (R5).
  - **FAIL:** Any `WITH (NOLOCK)`, legacy `DATETIME`/`MONEY`, unqualified table reference, procedure missing `SET XACT_ABORT ON`, or non-SARGable predicate on an indexed column.

## 6. References

- Extends: [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md), [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md)
- Version Policy: [VERSION-POLICY.md](../../VERSION-POLICY.md)
- Related Stack Standards: [STD-MSSQL-002](STD-MSSQL-002-sqlserver-indexing-procedures-ops.md)
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
- Official Sources: [SQL Server 2019 Lifecycle](https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2019), [SQL Server 2022 Lifecycle](https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2022), [SQL Server 2025 Lifecycle](https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2025)
