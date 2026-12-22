---
id: STD-ORA-002
title: Oracle Indexing, PL/SQL, Partitioning, Concurrency, Backup, and Security
domain: database
layer: stack
stacks:
  - oracle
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
  - oracle
  - plsql
  - indexing
  - partitioning
  - security
owner: data-architecture-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/database/.sqlfluff
---

# STD-ORA-002: Oracle Indexing, PL/SQL, Partitioning, Concurrency, Backup, and Security

## 1. Purpose & Context

Oracle Database OLTP performance and reliability rely heavily on correct B-tree vs. bitmap index selection, structured PL/SQL packages with bounded bulk processing, execution-plan verification, RMAN PITR recovery, and strict privilege separation. This overlay covers Oracle indexing, PL/SQL, partitioning, concurrency, backup, and security.

## 2. Scope & Version Applicability

- **Applies to:** All Oracle Database operational schemas, PL/SQL packages, partitioned tables, and administrative security baselines.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../../VERSION-POLICY.md)):**
  - **LTS (Mature Baseline):** **Oracle Database 19c** (Premier to `2029-12-31`, Extended to `2032-12-31`).
  - **Current LTS:** **Oracle AI Database 26ai** (replaces 23ai as a single continuous LTS line; Premier to `2031-12-31`).
  - **Non-LTS Innovation Release:** Oracle 21c (NOT for long-term production).
- **Edition & Option Notes:** Oracle Partitioning, Advanced Security (TDE / Data Redaction), and Enterprise online operations require corresponding **Enterprise Edition / Option licensing** (or Oracle Autonomous Database); verify licensing before specifying option-gated DDL.
- **Out of scope:** Core Oracle data types, FK indexing, bind variables, and implicit DDL commit rules ([STD-ORA-001](STD-ORA-001-oracle-standards.md)).

## 3. Rules

- **R1 (`MUST`):** Choose Oracle index types safely and verify execution plans with **`DBMS_XPLAN.DISPLAY_CURSOR`** (with `ALLSTATS LAST`):
  - Use **B-tree indexes** for all OLTP workloads and **function-based indexes** (e.g., `LOWER(email)`) when predicates transform columns.
  - **Prohibit bitmap indexes** on concurrent OLTP tables—bitmap index modifications lock wide row ranges and cause severe blocking/deadlocks (reserve bitmap indexes strictly for read-mostly/batch data warehouses).
- **R2 (`MUST`):** When **partitioning** large time-series or high-volume tables (where licensed):
  - Choose a partition key aligned with primary access and retention/archival predicates (e.g., range/interval partitioning on `created_at`).
  - Prefer **LOCAL** indexes over `GLOBAL` indexes so partition drops/truncates do not invalidate global indexes (or specify `UPDATE GLOBAL INDEXES` explicitly when a global unique index is unavoidable).
- **R3 (`MUST`):** Author production **PL/SQL** cleanly inside version-controlled **packages** (specification + body), never as loose unorganized standalone procedures:
  - Anchor variable types with `%TYPE` and `%ROWTYPE`.
  - Process multi-row datasets using **`BULK COLLECT` with an explicit `LIMIT`** (e.g., `LIMIT 500`–`1000` to bound PGA memory) paired with **`FORALL`** (never unbounded `BULK COLLECT` or row-by-row DML loops over large sets).
  - Never swallow exceptions with `WHEN OTHERS THEN NULL;`—log structured diagnostic context (`SQLCODE`, `SQLERRM`, `DBMS_UTILITY.FORMAT_ERROR_BACKTRACE`) and re-raise (`RAISE;`) (adapting [STD-CODE-002](../../../core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) R2).
- **R4 (`MUST`):** Manage **locking and concurrency** safely: use `SELECT ... FOR UPDATE NOWAIT` or `SKIP LOCKED` for contended queue/batch claims, acquire locks in deterministic key order, and restrict `PRAGMA AUTONOMOUS_TRANSACTION` strictly to out-of-band error/audit logging—never to work around mutating-table or business-transaction defects (adapting [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md) R5).
- **R5 (`MUST`):** Run production databases in `ARCHIVELOG` mode with scheduled **RMAN** full/incremental backups and archived redo logs supporting **Point-in-Time Recovery (PITR)**, and run documented RMAN `RESTORE VALIDATE` / isolated PITR restore drills at least quarterly.
- **R6 (`MUST`):** Enforce Oracle **encryption, Unified Auditing, and least-privilege roles** (adapting [STD-SEC-002](../../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R1, R4 and [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R3, R6, R7):
  - Separate schema-owner/migration accounts from runtime application accounts (never grant `DBA`, `SYSDBA`, or `ANY` privileges such as `SELECT ANY TABLE` to application users).
  - Protect `Confidential`/`Restricted` tablespaces using **TDE** (where licensed) and enforce TLS (`TCPS`) network encryption.
  - Enable **Unified Auditing** for privilege changes, DDL, failed logins, and sensitive PII access into segregated audit trails.

## 4. Examples

### Good

```sql
CREATE OR REPLACE PACKAGE BODY order_maintenance_pkg AS
  PROCEDURE archive_stale_orders(p_cutoff_utc IN TIMESTAMP WITH TIME ZONE) IS
    TYPE t_id_tab IS TABLE OF customer_orders.id%TYPE;
    l_ids t_id_tab;
    CURSOR c_stale IS
      SELECT id FROM customer_orders
      WHERE status = 'EXPIRED' AND updated_at < p_cutoff_utc;
  BEGIN
    OPEN c_stale;
    LOOP
      FETCH c_stale BULK COLLECT INTO l_ids LIMIT 500;
      EXIT WHEN l_ids.COUNT = 0;
      FORALL i IN 1 .. l_ids.COUNT
        UPDATE customer_orders SET status = 'ARCHIVED' WHERE id = l_ids(i);
      COMMIT;
    END LOOP;
    CLOSE c_stale;
  EXCEPTION
    WHEN OTHERS THEN
      IF c_stale%ISOPEN THEN CLOSE c_stale; END IF;
      RAISE;
  END archive_stale_orders;
END order_maintenance_pkg;
/
```

### Bad

```sql
-- Violates R1 (bitmap index on OLTP table) & R3 (silent WHEN OTHERS THEN NULL)
CREATE BITMAP INDEX ix_customer_orders_status ON customer_orders (status);
-- ...
EXCEPTION
  WHEN OTHERS THEN NULL;
```

## 5. Verification & Enforcement

- **Automated / CI:** Static SQL/PL/SQL checks rejecting `BITMAP INDEX` on OLTP schemas, `WHEN OTHERS THEN NULL`, unbounded `BULK COLLECT` without `LIMIT`, and `GRANT DBA` / `ANY` privileges; `DBMS_XPLAN.DISPLAY_CURSOR` review on critical queries; quarterly RMAN PITR validation.
- **Code Review / AI Check:** Inspect PL/SQL packages for `%TYPE`/`%ROWTYPE`, `BULK COLLECT LIMIT` + `FORALL`, proper exception re-raise, `LOCAL` partition indexes, `SKIP LOCKED`/`NOWAIT`, and least-privilege runtime roles.
- **Acceptance Criteria:**
  - **PASS:** Zero bitmap indexes on OLTP tables and critical plans verified via `DBMS_XPLAN` (R1); partitioned tables use aligned keys and `LOCAL` indexes where feasible (R2); PL/SQL uses packages, bounded `BULK COLLECT LIMIT` + `FORALL`, and zero `WHEN OTHERS THEN NULL` (R3); `AUTONOMOUS_TRANSACTION` is restricted to logging only (R4); `ARCHIVELOG` + RMAN PITR drills pass (R5); app users hold zero `DBA`/`ANY` roles, TLS/TDE and Unified Auditing are active (R6).
  - **FAIL:** Bitmap index on OLTP table, `WHEN OTHERS THEN NULL`, unbounded `BULK COLLECT`, application account with `DBA`/`SELECT ANY TABLE`, `NOARCHIVELOG` in production, or untested RMAN backups.

## 6. References

- Extends: [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md), [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md), [STD-ARCH-002](../../../core/architecture/STD-ARCH-002-reliability-and-observability.md), [STD-SEC-002](../../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md)
- Version Policy: [VERSION-POLICY.md](../../VERSION-POLICY.md)
- Related Stack Standards: [STD-ORA-001](STD-ORA-001-oracle-standards.md)
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
- Official Sources: [Oracle Database Documentation](https://docs.oracle.com/en/database/oracle/oracle-database/), [Oracle Lifetime Support Policy](https://www.oracle.com/assets/lsp-tech-chart-069290.pdf), [Oracle Database FAQ](https://www.oracle.com/database/faq/)
