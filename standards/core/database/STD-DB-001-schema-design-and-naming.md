---
id: STD-DB-001
title: Relational Schema Design and Naming Standards
domain: database
layer: core
stacks:
  - all
status: active
version: 1.0.0
severity: must
extends: []
applies_to:
  - database
  - schema-design
  - sql
owner: data-architecture-guild
last_reviewed: 2026-12-22
---

# STD-DB-001: Relational Schema Design and Naming Standards

## 1. Purpose & Context

Consistent database schemas, explicit relational constraints, and predictable naming conventions prevent data corruption, simplify cross-engine maintenance (PostgreSQL, SQL Server, Oracle, MySQL/MariaDB), and improve query clarity for engineers and AI assistants.

## 2. Scope

- **Applies to:** All relational database schemas, tables, views, constraints, and indexes across OLTP and operational datastores.
- **Out of scope:** Engine-specific storage parameters, partitioning syntax, and data types (covered under `standards/stacks/database/<engine>/`).

## 3. Rules

- **R1 (`MUST`):** Use lowercase `snake_case` ASCII identifiers for tables, columns, indexes, and constraints; avoid SQL reserved keywords, spaces, and quoted mixed-case names.
- **R2 (`MUST`):** Define an explicit primary key on every persistent table.
- **R3 (`MUST`):** Enforce data integrity at the database level using `NOT NULL`, `UNIQUE`, `CHECK`, and `FOREIGN KEY` constraints—do not rely solely on application-layer validation.
- **R4 (`MUST`):** Name constraints and indexes deterministically using prefixes:
  - Primary Key: `pk_<table>`
  - Foreign Key: `fk_<table>_<referenced_table>` (append column name if multiple FKs exist)
  - Unique: `uq_<table>_<columns>`
  - Check: `ck_<table>_<rule>`
  - Index: `ix_<table>_<columns>`
- **R5 (`MUST`):** Store all timestamps in UTC with timezone awareness where supported by the engine; avoid storing ambiguous local timestamps.
- **R6 (`MUST`):** Use exact fixed-point decimal types (`DECIMAL`/`NUMERIC`) for monetary values and financial quantities—never floating-point (`FLOAT`/`DOUBLE`).
- **R7 (`SHOULD`):** Include audit columns (`created_at`, `updated_at`, and `created_by`/`updated_by` where business-relevant) on core domain tables.
- **R8 (`SHOULD`):** Index foreign key columns used in joins and filter predicates, and validate query plans before adding redundant or wide composite indexes.

## 4. Examples

### Good

```sql
CREATE TABLE customer_orders (
  id              BIGINT        NOT NULL,
  customer_id     BIGINT        NOT NULL,
  total_amount    DECIMAL(18,2) NOT NULL,
  status          VARCHAR(32)   NOT NULL,
  created_at      TIMESTAMP     NOT NULL,
  updated_at      TIMESTAMP     NOT NULL,
  CONSTRAINT pk_customer_orders PRIMARY KEY (id),
  CONSTRAINT fk_customer_orders_customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT ck_customer_orders_total_non_negative CHECK (total_amount >= 0)
);
CREATE INDEX ix_customer_orders_customer_id ON customer_orders (customer_id);
```

### Bad

```sql
CREATE TABLE "OrderTbl" (
  "Amt" FLOAT,          -- floating-point money, quoted mixed-case, no PK, no NOT NULL (violates R1, R2, R3, R6)
  custId INT            -- unindexed, no FK constraint (violates R1, R3)
);
```

## 5. Verification & Enforcement

- **Automated / CI:** SQL lint checks (e.g., SQLFluff rules under `configs/database/`) on migration scripts.
- **Code Review / AI Check:** Inspect DDL PRs for naming prefixes, primary/foreign keys, `NOT NULL` defaults, exact numeric types for money, and UTC timestamps.

## 6. References

- Related Standards: `STD-DB-002`, `STD-SEC-002`
- Stack Overlays: `standards/stacks/database/{postgresql,sqlserver,oracle,mysql}/`
