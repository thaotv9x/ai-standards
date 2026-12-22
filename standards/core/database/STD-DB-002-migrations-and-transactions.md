---
id: STD-DB-002
title: Database Migrations and Transaction Safety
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
  - migrations
  - transactions
  - zero-downtime
owner: data-architecture-guild
last_reviewed: 2026-12-22
---

# STD-DB-002: Database Migrations and Transaction Safety

## 1. Purpose & Context

Uncontrolled schema changes, destructive rollouts, and long-running transactions are leading causes of production outages and data loss. Versioned, backward-compatible migrations and disciplined transaction boundaries protect availability and data integrity.

## 2. Scope

- **Applies to:** All schema/data migrations, DDL changes, and transactional application workflows across all operational relational databases.
- **Out of scope:** Isolated offline analytical ETL pipelines that do not share operational database locks or tables.

## 3. Rules

- **R1 (`MUST`):** Manage all schema changes exclusively through version-controlled, immutable, forward-only migration scripts using an approved migration tool. Manual ad-hoc DDL in shared or production environments is prohibited.
- **R2 (`MUST`):** Use the **Expand-and-Contract** pattern for breaking schema changes (renaming/dropping columns, narrowing types, adding `NOT NULL` constraints to populated tables) so old and new application versions operate concurrently without downtime:
  1. *Expand:* Add nullable column/table; deploy code writing to both old and new structures.
  2. *Backfill:* Populate historical rows in bounded batches.
  3. *Contract:* Switch reads, enforce constraints, and drop obsolete structures in a subsequent release.
- **R3 (`MUST NOT`):** Modify an already-applied migration script in place; always create a new sequential migration script.
- **R4 (`MUST`):** Document a rollback or forward-fix recovery plan for every production migration prior to approval.
- **R5 (`MUST`):** Keep database transactions short and scoped strictly to local data consistency. Never hold an open database transaction across external HTTP calls, remote queue acknowledgments, or user interaction waits.
- **R6 (`MUST`):** Execute large data backfills or bulk deletes in bounded batches (committing per batch and throttling as needed so individual lock durations stay brief) to avoid lock escalation, replication lag, and transaction log exhaustion.
- **R7 (`SHOULD`):** Create or alter indexes on large production tables using non-blocking/online engine options (defined in the relevant database stack overlay), and apply explicit optimistic or pessimistic concurrency control on contended mutable rows.

## 4. Examples

### Good

```text
V014__add_orders_currency_code.sql     # Step 1 (Expand): ADD COLUMN currency_code VARCHAR(3) NULL
V015__backfill_orders_currency.sql     # Step 2 (Backfill): Batched backfill with per-batch commits
V016__enforce_orders_currency_nn.sql   # Step 3 (Contract): Enforce NOT NULL after code writes verified
```

### Bad

```sql
-- Single destructive migration renaming a live column while older app instances still query it (violates R2)
ALTER TABLE customer_orders RENAME COLUMN amount TO total_amount;
```

## 5. Verification & Enforcement

- **Automated / CI:** Migration checksum immutability check in CI; automated migration execution against an ephemeral target-engine database; automated PR flagging for destructive DDL (`DROP TABLE`, `DROP COLUMN`, `ALTER COLUMN`) requiring Data Architecture Guild review.
- **Code Review / AI Check:** Verify expand-and-contract phasing, zero edits to historical migrations, documented recovery plan, bounded batching on backfills, and absence of external I/O inside transactions.
- **Acceptance Criteria:**
  - **PASS:** Schema change is an immutable sequential migration script (R1, R3); breaking changes follow Expand-and-Contract (R2); recovery/rollback plan is documented on PR (R4); transactions exclude external I/O (R5); bulk data changes run in bounded batches (R6).
  - **FAIL:** Edited historical migration, destructive live rename/drop without Expand-and-Contract, missing rollback/forward-fix plan, unbounded single-transaction backfill, or external HTTP call inside an open DB transaction.

## 6. References

- Related Standards: [STD-DB-001](STD-DB-001-schema-design-and-naming.md), [STD-ARCH-002](../architecture/STD-ARCH-002-reliability-and-observability.md)
- Workflow: [workflows/database-migration.md](../../../workflows/database-migration.md)
