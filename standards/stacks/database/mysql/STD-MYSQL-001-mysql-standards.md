---
id: STD-MYSQL-001
title: MySQL and MariaDB Schema, InnoDB, and Safe Migration Standards
domain: database
layer: stack
stacks:
  - mysql
status: active
version: 1.1.0
severity: must
extends:
  - STD-DB-001
  - STD-DB-002
applies_to:
  - database
  - mysql
  - mariadb
  - migrations
owner: data-architecture-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/database/.sqlfluff
---

# STD-MYSQL-001: MySQL and MariaDB Schema, InnoDB, and Safe Migration Standards

## 1. Purpose & Context

MySQL and MariaDB share historical roots but have diverged significantly in collations, JSON storage, online DDL behavior, and release lifecycles. This overlay defines explicit InnoDB, character-set, strict-mode, and safe migration rules while clearly distinguishing MySQL-specific and MariaDB-specific behavior.

## 2. Scope & Version Applicability

- **Applies to:** All MySQL and MariaDB operational databases, schemas, and migrations. **MySQL and MariaDB MUST NOT be treated as technically identical**—always declare the exact engine and version per repository.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../../VERSION-POLICY.md)):**
  - **MySQL:** **MySQL 8.4 LTS** (Recommended Production Baseline; Premier to `2029-04-30`, Extended to `2032-04-30`); **MySQL 9.7 LTS** (Premier to `2031-04-30` — validate ecosystem compatibility before cutover). Innovation releases are NOT for long-lived production. **MySQL 8.0 reached EOL (`8.0.46`, April 2026).**
  - **MariaDB:** Active Community LTS: **10.11 LTS** (Community EOL `2028-02-16`), **11.4 LTS** (Recommended Baseline; Community EOL `2029-05-29`, Enterprise `2030-01-16`), **11.8 LTS** (Community EOL `2028-06-04`), **12.3 LTS** (Community EOL `2029-06-12`). **MariaDB 10.6 Community Maintenance ended `2026-07-06`** (commercial/enterprise only).
- **Out of scope:** Composite/JSON indexing, InnoDB gap locks/deadlocks, binlog PITR, and security ([STD-MYSQL-002](STD-MYSQL-002-mysql-indexing-concurrency-ops.md)).

## 3. Rules

- **R1 (`MUST`):** Use `ENGINE=InnoDB` and `CHARACTER SET utf8mb4` with an explicit engine-appropriate collation (legacy `MyISAM` and 3-byte `utf8`/`utf8mb3` are prohibited):
  - **MySQL 8.4+ / 9.7 LTS:** Default to `utf8mb4_0900_ai_ci` (or `utf8mb4_0900_as_cs` where case/accent sensitivity is required).
  - **MariaDB 10.11+ / 11.4+ / 12.3 LTS:** Default to `utf8mb4_uca1400_ai_ci` (MariaDB `10.10+`) or `utf8mb4_unicode_ci` when backward compatibility with older tooling is required.
- **R2 (`MUST`):** Run servers and migration sessions in **strict SQL mode** (`STRICT_TRANS_TABLES`, `NO_ZERO_DATE`, `NO_ZERO_IN_DATE`, `ERROR_FOR_DIVISION_BY_ZERO`) so invalid inputs fail explicitly instead of silently truncating or inserting `0000-00-00`.
- **R3 (`MUST`):** Store UTC timestamps consistently per service using `DATETIME(6)` (avoids the 2038 limit on MySQL; enforce `time_zone = '+00:00'` on server and sessions) or `TIMESTAMP(6)` where 2038 limits do not apply *(note: MariaDB 11.x+ on 64-bit platforms extended `TIMESTAMP` beyond 2038, whereas MySQL `TIMESTAMP` remains capped at `2038-01-19`)* (adapting [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md) R5).
- **R4 (`MUST`):** Keep InnoDB clustered primary keys narrow and monotonic (`BIGINT UNSIGNED AUTO_INCREMENT` or binary-ordered `BINARY(16)` UUIDv7; on **MariaDB 10.7+**, native `UUID` type stores 16 bytes efficiently). Never use wide `VARCHAR(36)` random UUID strings as clustered PKs because InnoDB duplicates the PK into every secondary index.
- **R5 (`MUST`):** Specify `ALGORITHM=INSTANT` or `ALGORITHM=INPLACE, LOCK=NONE` explicitly on production `ALTER TABLE` / index operations where supported by the target engine/version, and use online schema-change tooling (e.g., `gh-ost`, `pt-online-schema-change`) whenever a blocking table copy is unavoidable (adapting [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md) R7).
- **R6 (`MUST`):** Account for **implicit DDL `COMMIT`** in both MySQL and MariaDB—keep one atomic DDL operation per migration step and never assume DDL rolls back inside a multi-statement transaction.
- **R7 (`SHOULD`):** Avoid `SELECT *` and verify query plans using `EXPLAIN` (or `EXPLAIN ANALYZE` on MySQL `8.4+` / `ANALYZE FORMAT=JSON` on MariaDB).

## 4. Examples

### Good (MySQL 8.4 LTS)

```sql
CREATE TABLE customer_orders (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  customer_id  BIGINT UNSIGNED NOT NULL,
  total_amount DECIMAL(18, 2)  NOT NULL,
  status       VARCHAR(32)     NOT NULL,
  created_at   DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at   DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT pk_customer_orders PRIMARY KEY (id),
  CONSTRAINT fk_customer_orders_customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  INDEX ix_customer_orders_customer_id (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

### Bad

```sql
-- Violates R1 (MyISAM, 3-byte utf8) & R4 (wide random VARCHAR(36) clustered PK)
CREATE TABLE customer_orders (
  id VARCHAR(36) PRIMARY KEY,
  note VARCHAR(255)
) ENGINE=MyISAM DEFAULT CHARSET=utf8;
```

## 5. Verification & Enforcement

- **Automated / CI:** SQLFluff (`--dialect mysql` with [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)); migration checks verifying `ENGINE=InnoDB`, `utf8mb4` + engine-matched collation, narrow PKs, strict SQL mode, and `ALGORITHM`/`LOCK` clauses on large-table alters; CI tests against the exact target engine container (MySQL vs. MariaDB).
- **Code Review / AI Check:** Confirm engine-specific rules (collation, `TIMESTAMP` 2038 limit, `JSON` binary vs. `LONGTEXT` alias on MariaDB) match the declared target engine.
- **Acceptance Criteria:**
  - **PASS:** Every table declares `ENGINE=InnoDB` and `utf8mb4` with an engine-valid collation (R1); strict SQL mode is active (R2); UTC timestamp strategy is consistent and 2038-safe (R3); clustered PKs are narrow/monotonic (R4); live alters declare `ALGORITHM`/`LOCK` or online migration tooling (R5); DDL steps are isolated per implicit-commit safety (R6).
  - **FAIL:** Any `MyISAM` or `utf8mb3` table, `VARCHAR(36)` clustered PK, missing strict SQL mode, MySQL collation applied blindly to MariaDB (or vice versa), or blocking live table-copy `ALTER TABLE`.

## 6. References

- Extends: [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md), [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md)
- Version Policy: [VERSION-POLICY.md](../../VERSION-POLICY.md)
- Related Stack Standards: [STD-MYSQL-002](STD-MYSQL-002-mysql-indexing-concurrency-ops.md)
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
- Official Sources: [MySQL 8.4 Reference Manual](https://dev.mysql.com/doc/refman/8.4/en/), [MySQL 8.0 EOL Release Notes](https://dev.mysql.com/doc/relnotes/mysql/8.0/en/), [MariaDB Maintenance Policy](https://mariadb.org/about/)
