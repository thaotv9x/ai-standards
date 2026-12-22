---
id: STD-DB-001
title: Relational Schema Design and Naming Standards
domain: database
layer: core
stacks:
  - all
status: active
version: 1.1.0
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

Consistent database schemas, explicit relational constraints, and portable naming conventions prevent data corruption, simplify cross-engine maintenance, and make schema intent unambiguous for both engineers and AI assistants.

## 2. Scope

- **Applies to:** All relational database schemas, tables, views, constraints, and indexes across OLTP and operational datastores.
- **Out of scope:** Engine-specific physical type mappings, storage parameters, character sets, and non-blocking DDL syntax (governed by engine overlays under `standards/stacks/database/`).

## 3. Rules

- **R1 (`MUST`):** Use lowercase `snake_case` ASCII identifiers (`[a-z][a-z0-9_]*`) for tables, columns, indexes, and constraints; avoid SQL reserved keywords, spaces, and quoted mixed-case identifiers. Keep every identifier **<= 63 ASCII bytes** to guarantee cross-engine portability without silent truncation.
- **R2 (`MUST`):** Define an explicit primary key on every persistent table.
- **R3 (`MUST`):** Enforce relational integrity at the database layer using `NOT NULL`, `UNIQUE`, `CHECK`, and `FOREIGN KEY` constraints—never rely exclusively on application-layer validation.
- **R4 (`MUST`):** Name constraints and indexes deterministically using prefixes (respecting the <= 63 ASCII-byte limit in R1):
  - Primary Key: `pk_<table>`
  - Foreign Key: `fk_<table>_<referenced_table>` (append abbreviated column name if multiple FKs reference the same table)
  - Unique: `uq_<table>_<columns>`
  - Check: `ck_<table>_<rule>`
  - Index: `ix_<table>_<columns>`
- **R5 (`MUST`):** Store all timestamps in UTC using timezone-aware timestamp types where supported by the target database engine; avoid storing ambiguous local wall-clock timestamps.
- **R6 (`MUST`):** Use exact fixed-point decimal types (`DECIMAL`/`NUMERIC`) for monetary values and financial quantities—never binary floating-point types (`FLOAT`/`DOUBLE`).
- **R7 (`SHOULD`):** Include standardized audit timestamp columns (`created_at`, `updated_at`, plus `created_by`/`updated_by` where business traceability is required) on core domain tables.
- **R8 (`SHOULD`):** Index foreign key columns used in joins, deletes, or filter predicates (note: specific engines may elevate FK indexing to `MUST`), and verify query execution plans before adding wide or redundant composite indexes.

## 4. Examples

### Good

```sql
-- Portable ANSI-style DDL illustrating naming, constraints, exact decimal, and UTC timezone-aware timestamps
CREATE TABLE customer_orders (
  id              BIGINT                   NOT NULL,
  customer_id     BIGINT                   NOT NULL,
  total_amount    DECIMAL(18, 2)           NOT NULL,
  status          VARCHAR(32)              NOT NULL,
  created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
  updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
  CONSTRAINT pk_customer_orders PRIMARY KEY (id),
  CONSTRAINT fk_customer_orders_customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT ck_customer_orders_total_non_neg CHECK (total_amount >= 0)
);

CREATE INDEX ix_customer_orders_customer_id ON customer_orders (customer_id);
```

*(Note: Target engine overlays map abstract types such as `BIGINT`, `VARCHAR`, and `TIMESTAMP WITH TIME ZONE` to engine-idiomatic equivalents where needed.)*

### Bad

```sql
CREATE TABLE "OrderTbl" (
  "Amt" FLOAT,          -- Violates R1 (quoted mixed-case), R2 (no PK), R3 (no NOT NULL), R6 (FLOAT money)
  created_at TIMESTAMP, -- Violates R5 (timezone-naive timestamp without UTC contract)
  custId INT            -- Violates R1 (camelCase), R3 (missing FK constraint)
);
```

## 5. Verification & Enforcement

- **Automated / CI:** SQL linter checks on all migration scripts verifying lowercase `snake_case`, naming prefixes, identifier byte length <= 63 ASCII bytes, and absence of `FLOAT`/`DOUBLE` on monetary fields.
- **Code Review / AI Check:** Inspect DDL PRs for explicit primary/foreign keys, `NOT NULL` defaults, deterministic constraint names, exact numeric types, and timezone-aware UTC timestamps.
- **Acceptance Criteria:**
  - **PASS:** Every new/modified identifier is lowercase ASCII `snake_case` <= 63 bytes (R1); every persistent table has an explicit PK (R2) and DB-level constraints with standard prefixes (R3, R4); timestamps follow UTC timezone-aware contract (R5); monetary columns use exact fixed-point decimals (R6).
  - **FAIL:** Any quoted mixed-case or > 63-byte identifier, table without PK, floating-point monetary column, or timezone-naive timestamp without documented engine overlay mapping.

## 6. References

- Related Standards: [STD-DB-002](STD-DB-002-migrations-and-transactions.md), [STD-SEC-002](../security/STD-SEC-002-input-validation-authn-authz-and-owasp.md)
- Stack Overlays Directory: [standards/stacks/README.md](../../stacks/README.md)
