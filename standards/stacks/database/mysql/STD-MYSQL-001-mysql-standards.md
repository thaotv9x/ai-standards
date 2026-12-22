---
id: STD-MYSQL-001
title: MySQL and MariaDB Schema, InnoDB, and Safe Migration Standards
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

MySQL and MariaDB require explicit engine, character-set, strict-mode, and InnoDB primary-key conventions to prevent silent data truncation, 4-byte Unicode failures, implicit DDL commits, and secondary-index bloat.

## 2. Scope

- **Applies to:** All MySQL (8.0+) and MariaDB (10.6+) operational databases, schemas, and migrations.
- **Out of scope:** Universal naming and migration strategy (`STD-DB-001`, `STD-DB-002`).

## 3. Rules

- **R1 (`MUST`):** Use `ENGINE=InnoDB` and `CHARACTER SET utf8mb4` with an explicit collation (e.g., `utf8mb4_0900_ai_ci` on MySQL 8+ or `utf8mb4_unicode_ci` on MariaDB). Legacy `MyISAM` and 3-byte `utf8`/`utf8mb3` are prohibited.
- **R2 (`MUST`):** Run servers and migration sessions in **strict SQL mode** (`STRICT_TRANS_TABLES`, `NO_ZERO_DATE`, `NO_ZERO_IN_DATE`, `ERROR_FOR_DIVISION_BY_ZERO`) so invalid values fail explicitly instead of silently truncating or inserting `0000-00-00`.
- **R3 (`MUST`):** Store UTC timestamps in `DATETIME(6)` (for wide date ranges beyond 2038, enforcing UTC at app/session level with `time_zone = '+00:00'`) or `TIMESTAMP(6)` where 2038 limits do not apply; document choice consistently per service.
- **R4 (`MUST`):** Keep InnoDB clustered primary keys narrow and monotonic (`BIGINT UNSIGNED AUTO_INCREMENT` or binary-ordered `BINARY(16)` UUIDv7). Never use wide `VARCHAR(36)` random UUID strings as clustered PKs—InnoDB copies the PK into every secondary index.
- **R5 (`MUST`):** Specify `ALGORITHM=INSTANT` or `ALGORITHM=INPLACE, LOCK=NONE` explicitly on production `ALTER TABLE` / index operations where supported, and use online schema-change tooling (e.g., `gh-ost` / `pt-online-schema-change`) when a table copy is unavoidable (`STD-DB-002 R7`).
- **R6 (`MUST`):** Remember that DDL causes an **implicit `COMMIT`** in MySQL/MariaDB—keep one atomic DDL change per migration step and never assume DDL rolls back inside a multi-statement transaction.
- **R7 (`SHOULD`):** Avoid `SELECT *` and verify composite index leftmost-prefix usage via `EXPLAIN` (and `EXPLAIN ANALYZE` on MySQL 8+).

## 4. Examples

### Good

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
-- Random VARCHAR(36) clustered PK, 3-byte utf8, MyISAM engine (violates R1, R4)
CREATE TABLE customer_orders (
  id VARCHAR(36) PRIMARY KEY,
  note VARCHAR(255)
) ENGINE=MyISAM DEFAULT CHARSET=utf8;
```

## 5. Verification & Enforcement

- **Automated / CI:** SQLFluff with `dialect = mysql` (`configs/database/.sqlfluff`); migration lint verifying `InnoDB`, `utf8mb4`, narrow PKs, and `ALGORITHM`/`LOCK` clauses on large-table alters.
- **Code Review / AI Check:** Inspect MySQL/MariaDB PRs for `utf8mb4`, strict mode compatibility, clustered PK width, online DDL safety, and implicit commit risks.

## 6. References

- Extends: `STD-DB-001`, `STD-DB-002`
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
