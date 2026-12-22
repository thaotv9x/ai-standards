# WF-004: Database Migration Workflow

- **ID:** `WF-004`
- **Status:** Active
- **Version:** `1.0.0`
- **Applies To:** All DDL, index, constraint, and data-backfill migrations across PostgreSQL, SQL Server, Oracle, and MySQL/MariaDB.
- **Key Standards:** `STD-DB-001`, `STD-DB-002`, `STD-PG-001`, `STD-MSSQL-001`, `STD-ORA-001`, `STD-MYSQL-001`, `STD-SEC-002`
- **Key Skills:** `SKL-008` (database-migration-review)

## Stages & Quality Gates

### Stage 1 — Design Schema & Compatibility Strategy
- **Inputs:** Feature/data requirement, target database engine, table size & traffic profile.
- **Activities:** Design DDL following `STD-DB-001` naming/types/constraints and the target engine overlay (`STD-PG/MSSQL/ORA/MYSQL-001`). Determine whether the change is backward-compatible or requires Expand-and-Contract (`STD-DB-002 R2`).
- **Exit Gate:** Migration steps split cleanly into zero-downtime phases where breaking.

### Stage 2 — Author Immutable Migration Script
- **Inputs:** Approved schema design.
- **Activities:** Create a new sequential versioned migration script (never edit applied migrations per `STD-DB-002 R3`). Include engine lock/timeout guards (`lock_timeout`, `DDL_LOCK_TIMEOUT`, `CONCURRENTLY` / `ONLINE = ON` / `ALGORITHM=INPLACE, LOCK=NONE` as applicable) and batched backfill logic.
- **Exit Gate:** SQLFluff (`configs/database/.sqlfluff`) passes cleanly.

### Stage 3 — AI & Peer Migration Review
- **Inputs:** Migration PR + rollback/forward-fix plan (`STD-DB-002 R4`).
- **Activities:** Run `SKL-008` to check lock hazards, unindexed foreign keys (critical on Oracle), type pitfalls, and expand-and-contract safety. Obtain Data Architecture Guild sign-off for destructive or large-table DDL.
- **Exit Gate:** Zero `[blocking]` migration findings; rollback/forward-fix strategy documented.

### Stage 4 — Dry-Run & Verification
- **Inputs:** Reviewed migration script.
- **Activities:** Execute migration in CI against an ephemeral target-engine database (e.g., Testcontainers) and dry-run against a realistic anonymized staging snapshot for high-volume tables; verify query plans (`EXPLAIN`).
- **Exit Gate:** Migration executes cleanly within lock/time budgets and integration tests pass.

### Stage 5 — Controlled Production Rollout
- **Inputs:** Verified migration artifact.
- **Activities:** Deploy Expand step before application rollout; monitor lock waits, replication lag, and error rates; execute Contract step only in a subsequent release after old code paths are retired.
- **Exit Gate:** Schema verified healthy in production.
