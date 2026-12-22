---
id: STD-MYSQL-002
title: MySQL & MariaDB Indexing, InnoDB Concurrency, Operations, Backup, and Security
domain: database
layer: stack
stacks:
  - mysql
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
  - mysql
  - mariadb
  - innodb
  - indexing
  - operations
owner: data-architecture-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/database/.sqlfluff
---

# STD-MYSQL-002: MySQL & MariaDB Indexing, InnoDB Concurrency, Operations, Backup, and Security

## 1. Purpose & Context

InnoDB clustered-index layouts, gap/next-key locking under `REPEATABLE READ`, divergent MySQL vs. MariaDB JSON mechanics, and binary-log PITR require explicit operational guardrails to avoid deadlocks, connection exhaustion, and silent data loss. This overlay governs indexing, concurrency, backup, monitoring, and security while explicitly distinguishing MySQL and MariaDB.

## 2. Scope & Version Applicability

- **Applies to:** All MySQL and MariaDB operational instances, InnoDB schemas, and query workloads.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../../VERSION-POLICY.md)):**
  - **MySQL:** **8.4 LTS** (Recommended Baseline) and **9.7 LTS** (validate ecosystem first); **MySQL 8.0 is EOL (`8.0.46`, April 2026)**.
  - **MariaDB:** Active Community LTS: **10.11**, **11.4** (Recommended Baseline), **11.8**, **12.3**; **MariaDB 10.6 Community Maintenance ended `2026-07-06`**.
- **Engine Divergence Notes:** MySQL stores `JSON` as a binary type and supports functional/multi-valued indexes; MariaDB implements `JSON` as an alias for `LONGTEXT` with `JSON_VALID` check and indexes JSON paths via virtual/persistent generated columns. Never deploy MySQL-only index syntax to MariaDB or vice versa.
- **Out of scope:** Engine/charset/strict-mode/DDL migration basics ([STD-MYSQL-001](STD-MYSQL-001-mysql-standards.md)).

## 3. Rules

- **R1 (`MUST`):** Design composite InnoDB indexes around the **leftmost prefix rule** (equality columns first, range/sort columns last) and prefer covering secondary indexes for hot reads. Avoid redundant prefix indexes (e.g., `(a)` when `(a, b)` already exists).
- **R2 (`MUST`):** Index queried `JSON` attributes explicitly rather than scanning raw JSON documents:
  - **MySQL 8.4+ / 9.7 LTS:** Use generated columns (`GENERATED ALWAYS AS (...) VIRTUAL/STORED`) with secondary indexes, or functional/multi-valued indexes (`CAST(col->'$.tags' AS CHAR(32) ARRAY)`) where arrays are queried.
  - **MariaDB 10.11+ / 11.4+ / 12.3 LTS:** Use `VIRTUAL` or `PERSISTENT` generated columns (`JSON_VALUE(col, '$.key')`) backed by explicit secondary B-tree indexes.
- **R3 (`MUST`):** Manage InnoDB **isolation levels, gap locks, and deadlocks** explicitly (adapting [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md) R5):
  - Evaluate `READ COMMITTED` vs. InnoDB's default `REPEATABLE READ` intentionally (note that `REPEATABLE READ` acquires gap/next-key locks that frequently trigger deadlocks on high-concurrency `INSERT ... ON DUPLICATE KEY` or range `UPDATE`s).
  - Configure bounded `innodb_lock_wait_timeout` (e.g., `<= 15s`), lock rows in deterministic order, and implement bounded retry on InnoDB deadlock error (`1213` / SQLSTATE `40001`).
- **R4 (`MUST`):** Enforce durable production **InnoDB configuration**: `innodb_flush_log_at_trx_commit = 1`, `sync_binlog = 1`, row-based binary logging (`binlog_format = ROW`), and appropriately sized `innodb_buffer_pool_size` (typically 60–75% of dedicated DB host RAM).
- **R5 (`MUST`):** Enable binary logging with scheduled hot physical/logical backups (e.g., `mysqldump --single-transaction`, Percona XtraBackup, or `mariadb-backup`) supporting **Point-in-Time Recovery (PITR)**, and run documented restore drills at least quarterly.
- **R6 (`MUST`):** Bound connection lifecycles (`max_connections` aligned with application pool budgets, explicit `wait_timeout` and `interactive_timeout`) and monitor query performance via **Performance Schema** and `slow_query_log` (with PII-safe logging per [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R4).
- **R7 (`MUST`):** Enforce **TLS and least-privilege access** (adapting [STD-SEC-002](../../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R1, R4 and [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R3, R6):
  - Require encrypted client transport (`REQUIRE SSL` / `require_secure_transport = ON`) with TLS 1.2+.
  - Separate migration/DDL accounts from runtime DML accounts (never grant `ALL PRIVILEGES` or `SUPER`/`SYSTEM_USER` to application users), enable encryption at rest (`InnoDB` tablespace/binlog encryption), and enable audit logging for privileged/PII operations.

## 4. Examples

### Good (Generated Column Index — Portable Across MySQL 8.4+ & MariaDB 11.4+)

```sql
ALTER TABLE order_events
  ADD COLUMN event_type VARCHAR(64)
    GENERATED ALWAYS AS (JSON_UNQUOTE(JSON_EXTRACT(payload, '$.type'))) VIRTUAL,
  ADD INDEX ix_order_events_event_type (event_type);
```

### Bad

```sql
-- Violates R1, R2, R7: full JSON table scan + overly broad application privileges
SELECT * FROM order_events WHERE JSON_EXTRACT(payload, '$.type') = 'PAID';
GRANT ALL PRIVILEGES ON *.* TO 'app_user'@'%';
```

## 5. Verification & Enforcement

- **Automated / CI:** Config check verifying `innodb_flush_log_at_trx_commit=1`, `sync_binlog=1`, `binlog_format=ROW`, `require_secure_transport=ON`, and bounded `innodb_lock_wait_timeout`; `EXPLAIN` / `EXPLAIN ANALYZE` checks confirming index usage and zero unintended `type=ALL` scans on large tables; scheduled PITR restore test.
- **Code Review / AI Check:** Verify leftmost-prefix composite index order, explicit engine-compatible JSON indexing, deadlock retry/isolation awareness, and least-privilege grants.
- **Acceptance Criteria:**
  - **PASS:** Composite indexes follow leftmost prefix with zero redundant prefixes (R1); queried JSON paths use generated-column or MySQL-verified functional indexes matching target engine (R2); isolation level, `innodb_lock_wait_timeout`, and deadlock retry are configured (R3); ACID durability flags (`1`/`1`/`ROW`) are enabled (R4); binlog PITR restore drills pass (R5); connection limits and Performance Schema/slow log are active (R6); TLS and least-privilege DML/DDL role separation are enforced (R7).
  - **FAIL:** Unindexed JSON predicate on large table, `GRANT ALL PRIVILEGES` for app user, `require_secure_transport=OFF`, `innodb_flush_log_at_trx_commit=0` in prod OLTP, or MySQL-only index DDL applied to MariaDB.

## 6. References

- Extends: [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md), [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md), [STD-ARCH-002](../../../core/architecture/STD-ARCH-002-reliability-and-observability.md), [STD-SEC-002](../../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md)
- Version Policy: [VERSION-POLICY.md](../../VERSION-POLICY.md)
- Related Stack Standards: [STD-MYSQL-001](STD-MYSQL-001-mysql-standards.md)
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
- Official Sources: [MySQL 8.4 InnoDB Locking & Transactions](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html), [MySQL 8.4 Secondary Indexes & Generated Columns](https://dev.mysql.com/doc/refman/8.4/en/create-table-secondary-indexes.html), [MariaDB JSON & Generated Columns](https://mariadb.com/kb/en/json-data-type/), [MariaDB Maintenance Policy](https://mariadb.org/about/)
