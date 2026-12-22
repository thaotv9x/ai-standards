---
id: STD-DB-002
title: Database Migrations and Transaction Safety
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
  - migrations
  - transactions
  - zero-downtime
owner: data-architecture-guild
last_reviewed: 2026-12-22
---

# STD-DB-002: Database Migrations and Transaction Safety

## 1. Purpose & Context

Uncontrolled schema changes, destructive rollouts, and long-running transactions are leading causes of production outages and data loss. Versioned, backward-compatible migrations and disciplined transaction scopes protect availability and data consistency.

## 2. Scope

- **Applies to:** All schema/data migrations, DDL changes, and transactional application workflows across all supported database engines.
- **Out of scope:** One-off offline analytics ETL pipelines isolated from operational databases.

## 3. Rules

- **R1 (`MUST`):** Manage all schema changes exclusively through version-controlled, immutable, forward-only migration scripts (e.g., Flyway, Liquibase, or engine-approved migration tools). Manual ad-hoc DDL in shared or production environments is prohibited.
- **R2 (`MUST`):** Use the **Expand-and-Contract** pattern for breaking schema changes (renaming/dropping columns, narrowing types, adding `NOT NULL` constraints to populated tables) so old and new application versions can run concurrently during deployment:
  1. *Expand:* Add nullable column/table; deploy code writing to both.
  2. *Backfill:* Populate historical rows in bounded batches.
  3. *Contract:* Switch reads, enforce constraints, and drop obsolete structures in a subsequent release.
- **R3 (`MUST NOT`):** Modify an already-applied migration script in place; always create a new sequential migration.
- **R4 (`MUST`):** Document a rollback or forward-fix strategy for every production migration before approval.
- **R5 (`MUST`):** Keep database transactions short and focused on local data consistency. Never hold an open database transaction across external HTTP calls, queue publishes requiring remote acks, or user interaction waits.
- **R6 (`MUST`):** Execute large data backfills or bulk deletes in bounded batches with throttling/commits per batch to prevent table lock escalation, replication lag, and transaction log exhaustion.
- **R7 (`SHOULD`):** Create indexes using non-blocking/online engine options on large production tables (see engine-specific stack standards).

## 4. Examples

### Good

```text
V014__add_orders_currency_code.sql     -- Step 1: ADD COLUMN currency_code VARCHAR(3) NULL
V015__backfill_orders_currency.sql     -- Step 2: Batched backfill of existing rows
V016__enforce_orders_currency_nn.sql   -- Step 3: Set NOT NULL after deployment verifies writes
```

### Bad

```sql
-- Single migration renaming a live column while v1 app instances still query the old name (violates R2)
ALTER TABLE orders RENAME COLUMN amount TO total_amount;
```

## 5. Verification & Enforcement

- **Automated / CI:** Migration checksum validation in CI; test migrations against a realistic schema snapshot before merge; flag destructive DDL (`DROP TABLE`, `DROP COLUMN`, `ALTER COLUMN`) for mandatory Data Architecture Guild review.
- **Code Review / AI Check:** Verify expand-and-contract safety, absence of edits to historical migrations, bounded backfill batching, and absence of external I/O inside transaction blocks.

## 6. References

- Related Standards: `STD-DB-001`, `STD-ARCH-002`
- Workflow: `workflows/database-migration.md` (Phase 4)
