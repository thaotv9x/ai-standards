---
id: WF-004
name: database-migration
title: Database Migration Workflow
status: active
version: 1.1.0
applies_to:
  - postgresql
  - mysql
  - sqlserver
  - oracle
orchestrator: AGT-001
agents_involved:
  - AGT-001
  - AGT-005
  - AGT-006
  - AGT-007
  - AGT-008
standards_referenced:
  - STD-DB-001
  - STD-DB-002
  - STD-SEC-001
  - STD-SEC-002
  - STD-SEC-003
  - STD-PG-001
  - STD-PG-002
  - STD-MYSQL-001
  - STD-MYSQL-002
  - STD-MSSQL-001
  - STD-MSSQL-002
  - STD-ORA-001
  - STD-ORA-002
skills_referenced:
  - SKL-003
  - SKL-005
  - SKL-008
  - SKL-011
stages:
  - design-schema-and-compatibility
  - author-immutable-migration
  - parallel-migration-and-security-review
  - ephemeral-dry-run-verification
  - controlled-production-rollout
hitl_gates:
  - DBA and Human Owner approval for any production-impacting DDL or breaking Expand-and-Contract plan
  - Security/Privacy approval for schema changes affecting Restricted/PII columns, retention, TDE, or RLS
  - Human execution and Go/No-Go sign-off for staging snapshot dry-runs and production rollout
max_repair_attempts: 2
owner: standards-maintainers
---

# WF-004: Database Migration Workflow

## 1. Purpose & Applicability

Safe, zero-downtime-oriented schema evolution workflow for all DDL, index, constraint, and data-backfill migrations across **PostgreSQL**, **MySQL / MariaDB**, **Microsoft SQL Server**, and **Oracle Database**. Agents NEVER hold production database credentials or execute against production (`ai/mcp/tool-permission-policy.yaml`).

## 2. Stages, Agent Ownership & Handoff Contracts

Every stage transition MUST exchange validated `TaskEnvelope` and `ResultEnvelope` payloads conforming to [schemas/task-envelope.schema.json](../schemas/task-envelope.schema.json).

### Stage 1 — `design-schema-and-compatibility`
- **Owner Agent:** `AGT-005` (`database-engineer`) | **Execution Mode:** Sequential
- **Inputs:** Approved feature/data spec, exact target engine and version (distinguishing MySQL vs. MariaDB and SQL Server edition capabilities), table size & traffic profile.
- **Skills & Standards:** `SKL-008`, `SKL-011`; `STD-DB-001`, `STD-DB-002`, `STD-SEC-003`, and target engine standards (`STD-PG/MYSQL/MSSQL/ORA-001..002`).
- **Activities:** Design normalized DDL, UTC timestamp columns, explicit constraint/index names, PII classification/encryption/RLS requirements, and Expand-and-Contract phasing (`STD-DB-002 R2`).
- **Expected Outputs & Exit Gate:** Engine-accurate migration design + explicit rollback or forward-fix compensation plan (`STD-DB-002 R4`).

### Stage 2 — `author-immutable-migration`
- **Owner Agent:** `AGT-005` (`database-engineer`) | **Execution Mode:** Sequential
- **Inputs:** Approved migration design + migration `allowed_write_paths`.
- **Skills & Standards:** `SKL-008`; `STD-DB-002`, target engine standards.
- **Activities:** Author a new sequential versioned migration file (NEVER edit previously applied migrations per `STD-DB-002 R3`). Include engine-appropriate lock/timeout guards (`lock_timeout`, `DDL_LOCK_TIMEOUT`, `CONCURRENTLY` / `ONLINE = ON` / `ALGORITHM=INPLACE, LOCK=NONE` per engine/edition) and batched backfills. Run SQLFluff with the target engine dialect config under [configs/database/.sqlfluff](../configs/database/.sqlfluff) (see [configs/README.md](../configs/README.md)) when available (if `sqlfluff` CLI is unavailable locally, explicitly record it as unverified rather than claiming a pass).
- **Expected Outputs & Exit Gate:** Versioned migration script created strictly within `allowed_write_paths` with lint output (or explicit local-CLI deferral note).

### Stage 3 — `parallel-migration-and-security-review`
- **Owner Agents:** `AGT-008` (`code-reviewer`) + `AGT-006` (`security-reviewer`) | **Execution Mode:** Parallel read-only review
- **Inputs:** Migration PR diff, rollback/forward-fix plan, target engine metadata pinned to `commit_sha`.
- **Skills & Standards:** `SKL-008`, `SKL-003`; `STD-DB-001`, `STD-DB-002`, `STD-SEC-001`, `STD-SEC-003`, engine standards.
- **Activities:** Concurrently inspect lock hazards, unindexed foreign keys (blocking on Oracle), table-rewrite pitfalls, SQL injection in dynamic SQL/PL-SQL/T-SQL, least-privilege grants, PII/TDE/RLS compliance, and absence of hardcoded credentials.
- **Expected Outputs & Exit Gate:** Zero `[blocking]` migration or security findings (<= 2 repair cycles).

### Stage 4 — `ephemeral-dry-run-verification`
- **Owner Agents:** `AGT-005` (`database-engineer`) + `AGT-007` (`qa-tester`) | **Execution Mode:** Sequential
- **Inputs:** Reviewed migration script + ephemeral target-engine container (synthetic data ONLY; zero production PII).
- **Skills & Standards:** `SKL-008`, `SKL-005`; `STD-DB-002`, `STD-TEST-002`.
- **Activities:** Execute migration against an ephemeral target-engine database (e.g., Testcontainers), capture query-plan evidence (`EXPLAIN ANALYZE` / `DBMS_XPLAN` / Query Store), and run integration tests verifying application compatibility.
- **Expected Outputs & Exit Gate:** Ephemeral dry-run and integration tests pass with verbatim command output and exit codes.

### Stage 5 — `controlled-production-rollout`
- **Owner:** Human DBA / Release Owner (NO autonomous agent execution in production) | **Execution Mode:** Human-in-the-Loop Gate (`NEEDS_HUMAN_APPROVAL`)
- **Inputs:** Verified migration artifact, human-approved rollback/forward-fix runbook, staging anonymized snapshot dry-run results (for high-volume tables).
- **Activities:** Human operator deploys Expand step ahead of application rollout, monitors lock waits, replication lag, and error rates, and schedules Contract step only in a later release after old code paths are retired.
- **Expected Outputs & Exit Gate:** Human operator confirms production schema health and closes release ticket.

## 3. Mandatory Human-in-the-Loop (HITL) Gates

1. DBA / Human Owner approval for any production-impacting DDL, large-table index/backfill, or breaking Expand-and-Contract plan.
2. Security/Privacy sign-off for Restricted/PII columns, retention/deletion rules, TDE, or RLS changes.
3. Human execution of staging snapshot dry-runs and all production migration rollouts (strictly prohibited for AI Agents).
