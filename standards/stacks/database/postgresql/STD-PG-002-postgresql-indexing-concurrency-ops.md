---
id: STD-PG-002
title: PostgreSQL Indexing, Concurrency, Operations, Backup, and Security
domain: database
layer: stack
stacks:
  - postgresql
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
  - postgresql
  - indexing
  - concurrency
  - operations
  - security
owner: data-architecture-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/database/.sqlfluff
---

# STD-PG-002: PostgreSQL Indexing, Concurrency, Operations, Backup, and Security

## 1. Purpose & Context

Beyond schema DDL, PostgreSQL reliability and performance depend on choosing the right index access method, bounding MVCC bloat and idle transactions, validating WAL-based PITR backups, and enforcing role-level security. This overlay governs PostgreSQL indexing, concurrency, monitoring, recovery, and security.

## 2. Scope & Version Applicability

- **Applies to:** All PostgreSQL operational instances, SQL workloads, and database operations.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../../VERSION-POLICY.md)):**
  - **Officially Supported:** PostgreSQL **15, 16, 17, 18, and 19** (`19` released `2026-11-19`); **Recommended Production Baseline:** **16, 17, or 18**; **EOL:** PostgreSQL 14 (`2026-11-12`) and earlier.
- **Version-Sensitive Notes:** `pg_stat_io` system view is available in **PostgreSQL 16+**; `CREATE INDEX CONCURRENTLY` supports partitioned tables across all supported versions (`15+`).
- **Out of scope:** Core schema naming & DDL migration mechanics ([STD-PG-001](STD-PG-001-postgresql-standards.md)).

## 3. Rules

- **R1 (`MUST`):** Select index access methods intentionally based on workload and verify via `EXPLAIN (ANALYZE, BUFFERS)`:
  - **B-tree:** Default for equality, range, and sorting predicates; use `INCLUDE (...)` covering columns to enable Index-Only Scans without bloating key order.
  - **GIN:** `JSONB`, array containment, and full-text search (`tsvector` generated column + `to_tsvector` — never index un-normalized `LIKE '%term%'` on large tables without trigram/GIN).
  - **GiST:** Geospatial (`PostGIS`), range types, and exclusion constraints.
  - **BRIN:** Large append-only time-series/audit tables correlated with physical storage order.
  - Use **partial indexes** (`WHERE status = 'PENDING'`) and **expression indexes** (`LOWER(email)`) to minimize index footprint and write amplification.
- **R2 (`MUST`):** Guard MVCC concurrency and prevent lock/deadlock cascades (adapting [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md) R5 and [STD-ARCH-002](../../../core/architecture/STD-ARCH-002-reliability-and-observability.md) R1):
  - Set `idle_in_transaction_session_timeout` (e.g., `<= 30s`) and application `statement_timeout` on OLTP roles.
  - Acquire multi-row locks in deterministic key order; use `SELECT ... FOR UPDATE SKIP LOCKED` for job/queue workers and explicit retry on SQLSTATE `40P01` (deadlock) / `40001` (serialization failure) when using `REPEATABLE READ`/`SERIALIZABLE`.
- **R3 (`MUST`):** Keep **autovacuum** enabled on all operational tables, tune per-table vacuum/analyze scale factors on high-churn tables, and monitor dead-tuple bloat and transaction ID (`xmin`/`relfrozenxid`) wraparound thresholds before wraparound risk occurs.
- **R4 (`MUST`):** Enable continuous **WAL archiving** paired with scheduled base backups (`pg_basebackup` or managed snapshots) supporting **Point-in-Time Recovery (PITR)**, and execute documented automated restore drills into an isolated environment at least quarterly.
- **R5 (`MUST`):** Enable `pg_stat_statements` (and `pg_stat_io` on PostgreSQL `16+`) for query latency/I/O observability and configure slow-query logging (`log_min_duration_statement`) with parameter redaction where PII may appear ([STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R4).
- **R6 (`MUST`):** Enforce PostgreSQL **least-privilege security and privacy** (adapting [STD-SEC-002](../../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R1, R4 and [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R3, R6):
  - Separate migration/DDL owner roles from runtime application DML roles (never run application traffic as `postgres` superuser or table owner).
  - Require TLS with certificate verification (`sslmode=verify-full`) and `scram-sha-256` authentication (never `md5` or `trust`).
  - Use **Row-Level Security (RLS)** on multi-tenant tables where database-enforced tenant isolation is required, and enable audit logging (e.g., `pgAudit`) for privileged/DDL/PII-access events.

## 4. Examples

### Good

```sql
-- Partial covering index for active pending orders only (R1)
CREATE INDEX CONCURRENTLY ix_customer_orders_pending_created
  ON customer_orders (created_at)
  INCLUDE (customer_id, total_amount)
  WHERE status = 'PENDING';

-- Generated tsvector + GIN for full-text search (R1)
ALTER TABLE product_catalog
  ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, ''))) STORED;

CREATE INDEX CONCURRENTLY ix_product_catalog_search_gin
  ON product_catalog USING GIN (search_vector);
```

### Bad

```sql
-- Violates R3 & R6: disabling autovacuum and granting superuser to application role
ALTER TABLE customer_orders SET (autovacuum_enabled = false);
ALTER ROLE app_runtime WITH SUPERUSER;
```

## 5. Verification & Enforcement

- **Automated / CI:** Configuration audit verifying `autovacuum = on`, `idle_in_transaction_session_timeout`, `password_encryption = scram-sha-256`, `pg_stat_statements` enabled, and non-superuser application roles; scheduled PITR restore test job; `EXPLAIN (ANALYZE, BUFFERS)` checks on critical queries.
- **Code Review / AI Check:** Inspect index type selection (B-tree/GIN/GiST/BRIN/partial), lock ordering / `SKIP LOCKED`, role separation, and RLS policies where multi-tenant.
- **Acceptance Criteria:**
  - **PASS:** New indexes match access pattern and are validated by `EXPLAIN (ANALYZE, BUFFERS)` (R1); `idle_in_transaction_session_timeout` and deterministic locking are configured (R2); autovacuum and wraparound alerting are active (R3); WAL PITR backups are tested via restore drills (R4); `pg_stat_statements` monitors query performance without logging raw PII (R5); app traffic uses least-privilege non-owner roles, `scram-sha-256`, and TLS `verify-full` (R6).
  - **FAIL:** Disabled autovacuum, superuser/owner credentials used by application runtime, `md5`/`trust` auth, untested backups, or unindexed full-text/JSONB scans on high-traffic tables.

## 6. References

- Extends: [STD-DB-001](../../../core/database/STD-DB-001-schema-design-and-naming.md), [STD-DB-002](../../../core/database/STD-DB-002-migrations-and-transactions.md), [STD-ARCH-002](../../../core/architecture/STD-ARCH-002-reliability-and-observability.md), [STD-SEC-002](../../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-SEC-003](../../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md)
- Version Policy: [VERSION-POLICY.md](../../VERSION-POLICY.md)
- Related Stack Standards: [STD-PG-001](STD-PG-001-postgresql-standards.md)
- Enforcement Config: [configs/database/.sqlfluff](../../../../configs/database/.sqlfluff)
- Official Sources: [PostgreSQL Index Types](https://www.postgresql.org/docs/current/indexes-types.html), [PostgreSQL Concurrency Control (MVCC)](https://www.postgresql.org/docs/current/mvcc.html), [PostgreSQL Continuous Archiving & PITR](https://www.postgresql.org/docs/current/continuous-archiving.html), [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
