---
id: STD-MSSQL-001
title: SQL Server Schema, T-SQL, and Safe Migration Standards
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

Microsoft SQL Server exhibits distinct locking/blocking behavior, implicit type-conversion index scans, and T-SQL error-handling quirks. This overlay defines SQL Server-specific rules for reliable schemas, performant queries, and safe migrations.

## 2. Scope

- **Applies to:** All Microsoft SQL Server (2019+/Azure SQL) databases, T-SQL scripts, stored procedures, and migrations.
- **Out of scope:** Universal naming and migration strategy (`STD-DB-001`, `STD-DB-002`).

## 3. Rules

- **R1 (`MUST`):** Use `DATETIMEOFFSET(3)` or UTC `DATETIME2(3)` (never legacy `DATETIME`/`SMALLDATETIME`), `DECIMAL(p,s)` (never `MONEY`/`FLOAT`), and `NVARCHAR(n)` for Unicode text (avoid deprecated `TEXT`/`NTEXT`/`IMAGE`).
- **R2 (`MUST`):** Always schema-qualify object references (e.g., `dbo.customer_orders`) to prevent plan-cache pollution and ambiguous schema resolution.
- **R3 (`MUST`):** Begin every stored procedure and multi-statement transactional T-SQL script with `SET NOCOUNT ON;` and `SET XACT_ABORT ON;` so runtime errors reliably abort and roll back open transactions.
- **R4 (`MUST NOT`):** Use `WITH (NOLOCK)` or `READ UNCOMMITTED` as a blanket performance shortcut—it permits dirty, phantom, and skipped reads. Enable **Read Committed Snapshot Isolation (RCSI)** at the database level instead.
- **R5 (`MUST`):** Write SARGable predicates matching exact column data types (e.g., avoid wrapping indexed columns in functions like `YEAR(created_at) = 2026` or comparing `VARCHAR` parameters to `NVARCHAR` columns, which triggers implicit conversion scans).
- **R6 (`SHOULD`):** Use `WITH (ONLINE = ON)` (and `WAIT_AT_LOW_PRIORITY` where supported) when creating or rebuilding indexes on busy production tables (`STD-DB-002 R7`).
- **R7 (`SHOULD`):** Choose a narrow, static, ever-increasing clustered primary key (`BIGINT IDENTITY` or sequential key) rather than random `UNIQUEIDENTIFIER` (`NEWID()`) to avoid severe page splits and index fragmentation.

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
-- Missing schema prefix, NOLOCK dirty reads, non-SARGable predicate on indexed column (violates R2, R4, R5)
SELECT * FROM customer_orders WITH (NOLOCK)
WHERE YEAR(created_at) = 2026;
```

## 5. Verification & Enforcement

- **Automated / CI:** SQLFluff with `dialect = tsql` (`configs/database/.sqlfluff`); static scan rejecting `NOLOCK`, `DATETIME`, `MONEY`, and unqualified table names.
- **Code Review / AI Check:** Verify `SET XACT_ABORT ON`, `SET NOCOUNT ON`, SARGable predicates, RCSI compatibility, and `ONLINE = ON` for production index DDL.

## 6. References

- Extends: `STD-DB-001`, `STD-DB-002`
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
