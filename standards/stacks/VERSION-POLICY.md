# Technology Stack Version Policy

- **Verification Date:** `2026-12-22`
- **Scope:** Centralized version governance for all active Phase 3 Technology Stack Standards (`standards/stacks/`). Individual Stack Standards reference this policy rather than duplicating contradictory version tables.

## Governance Principles

1. **Support Categories Are Distinct:** Never treat *Officially Supported*, *Recommended Production*, *LTS*, *Innovation/Non-LTS*, *Legacy*, *Community Support*, *Commercial/Extended Support*, and *End-of-Life (EOL)* as interchangeable.
2. **Latest ≠ Automatically Production-Ready:** Newly released major versions MUST NOT be adopted automatically in production without verifying ecosystem compatibility (drivers, extensions, ORMs, build plugins, and managed cloud service support).
3. **Revalidation Trigger:** Revalidate this matrix whenever a vendor announces a new LTS release, EOL milestone, or breaking compatibility shift.

---

## 1. Java & Spring Boot

| Component | Officially Supported | Recommended Production | LTS / Track | Legacy / Commercial Only | EOL |
|---|---|---|---|---|---|
| **Java SE** | Java 17, 21, 25 (LTS) | **Java 21 LTS** or **Java 25 LTS** (subject to dependency compatibility) | 17, 21, 25 are LTS per Oracle Java SE Roadmap | Java 17 LTS (baseline minimum for Spring Boot 4.x) | Java 8/11 OSS, non-LTS interim releases |
| **Spring Boot** | **4.x** (latest stable: `4.2.0`, built on Spring Framework `7.1.0+`, min Java 17, tested through Java 27) | **Spring Boot 4.x** (validate starter/library compatibility before upgrading to newest minor `4.2.x`) | SemVer minor lines per Spring Support Policy | **Spring Boot 3.5.x** (`3.5.16` on `2026-06-25` was the final OSS release; commercial/extended support only) | 3.4.x and earlier OSS |
| **Build Tools (for Spring Boot 4.2)** | Maven `>= 3.6.3`; Gradle `>= 8.14` or `9.x` | Latest patched Maven 3.9.x or Gradle 8.14+/9.x wrapper pinned in repo | — | — | — |

- **Official Sources:**
  - Oracle Java SE Support Roadmap: https://www.oracle.com/java/technologies/java-se-support-roadmap.html
  - Spring Boot System Requirements: https://docs.spring.io/spring-boot/system-requirements.html
  - Spring Boot Supported Versions: https://github.com/spring-projects/spring-boot/wiki/Supported-Versions
  - Spring Boot 3.5.16 Final OSS Release Notice: https://spring.io/blog/2026/06/25/spring-boot-3-5-16-available-now

---

## 2. Angular & TypeScript

| Angular Version | Support Status | Node.js Compatibility | TypeScript Compatibility | RxJS Compatibility |
|---|---|---|---|---|
| **Angular 22.x** | **Active** (evaluate ecosystem/UI-lib readiness before immediate production migration) | `^22.22.3 \|\| ^24.15.0 \|\| ^26.0.0` | `>=6.0.0 <6.1.0` | `^6.5.3 \|\| ^7.4.0` |
| **Angular 21.x** | **LTS** (recommended stable production baseline until ecosystem validates 22.x) | `^20.19.0 \|\| ^22.12.0 \|\| ^24.0.0` | `>=5.9.0 <6.0.0` | `^6.5.3 \|\| ^7.4.0` |
| **Angular 20 and earlier** | **Unsupported / EOL** under official release policy | — | — | — |

- **Official Sources:**
  - Angular Versioning and Releases: https://angular.dev/reference/releases
  - Angular Version Compatibility Matrix: https://angular.dev/reference/versions

---

## 3. PostgreSQL

- **Supported Majors (~5-year lifecycle):** **PostgreSQL 15, 16, 17, 18, and 19** (`19` released `2026-11-19`).
- **Recommended Production Baseline:** **PostgreSQL 16, 17, or 18** (validate extensions, JDBC/client drivers, and managed cloud availability before adopting newly released PostgreSQL 19 in production).
- **End-of-Life (EOL):** **PostgreSQL 14** (EOL `2026-11-12`) and earlier.
- **Official Source:** PostgreSQL Versioning Policy — https://www.postgresql.org/support/versioning/

---

## 4. MySQL & MariaDB *(Distinct Engines — Never Treat as Identical)*

### MySQL (Oracle)
- **Active LTS (Recommended Production Baseline):** **MySQL 8.4 LTS** (Premier Support until `2029-04-30`, Extended Support until `2032-04-30`).
- **Newer LTS:** **MySQL 9.7 LTS** (released `2026-04-21`; Premier until `2031-04-30`, Extended until `2034-04-30` — validate drivers, tooling, and managed-service support prior to production migration; upgrades from 8.0 MUST step through 8.4 LTS).
- **Innovation Releases (Non-LTS):** e.g., `9.0`–`9.6` — short-lived; NOT recommended for long-lived production services.
- **End-of-Life (EOL):** **MySQL 8.0** reached EOL with `8.0.46` in **April 2026** (Sustaining/commercial only).
- **Official Sources:**
  - MySQL 8.0 Release Notes: https://dev.mysql.com/doc/relnotes/mysql/8.0/en/
  - MySQL 8.4 Reference Manual: https://dev.mysql.com/doc/refman/8.4/en/

### MariaDB *(Distinct Engine, Collation, and Lifecycle)*
- **Active Community LTS:**
  - **MariaDB 10.11 LTS:** Community EOL `2028-02-16`
  - **MariaDB 11.4 LTS (Recommended Community Production Baseline):** Community EOL `2029-05-29` (Enterprise until `2030-01-16`; Extended Enterprise until `2033-01-16`)
  - **MariaDB 11.8 LTS:** Community EOL `2028-06-04` (Enterprise until `2030-10-22`; Extended Enterprise until `2033-10-22`)
  - **MariaDB 12.3 LTS:** Community EOL `2029-06-12` (Enterprise until `2031-11-03`; Extended Enterprise until `2034-11-03` — validate drivers/managed support before production rollout)
- **End-of-Life (Community):** **MariaDB 10.6** Community Maintenance ended **`2026-07-06`** (commercial Enterprise/Extended support only).
- **Official Source:** MariaDB Maintenance Policy — https://mariadb.org/about/

---

## 5. Microsoft SQL Server

| Version | Release Date | Mainstream Support Ends | Extended Support Ends (EOL) | Status / Guidance |
|---|---|---|---|---|
| **SQL Server 2025** | `2025-11-18` | `2031-01-07` | `2036-01-07` | Supported Mainstream (validate drivers, HA tooling, and third-party compatibility before prod cutover) |
| **SQL Server 2022** | `2022-11-16` | `2028-01-12` | `2033-01-12` | **Recommended Production Baseline** (alongside Azure SQL Database / Managed Instance) |
| **SQL Server 2019** | `2019-11-04` | `2025-02-28` *(ended)* | `2030-01-08` | **Legacy / Extended Support Only** (security fixes only; plan migration to 2022/2025 or Azure SQL) |

- **Edition-Specific Feature Notes:** Online index operations (`WITH (ONLINE = ON)`) require **Enterprise Edition** or Azure SQL; TDE is available in Standard (2019+), Enterprise, and Azure SQL.
- **Official Sources:**
  - SQL Server 2019 Lifecycle: https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2019
  - SQL Server 2022 Lifecycle: https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2022
  - SQL Server 2025 Lifecycle: https://learn.microsoft.com/en-us/lifecycle/products/sql-server-2025

---

## 6. Oracle Database

- **Oracle Database 19c (LTS — Recommended Mature Baseline):** Premier Support until **`2029-12-31`**, Extended Support until **`2032-12-31`**.
- **Oracle AI Database 26ai (Current LTS):** Replaces 23ai as a single continuous LTS release family (do NOT treat 23ai and 26ai as separate independent LTS lines); Premier Support until **`2031-12-31`** (Extended Support TBD per Oracle Lifetime Support Policy). Validate drivers and enterprise tooling prior to production adoption.
- **Oracle Database 21c (Innovation Release — Non-LTS):** Premier Support ends `2027-07`; no Extended Support — NOT for long-lived production systems.
- **Official Sources:**
  - Oracle Database Documentation: https://docs.oracle.com/en/database/oracle/oracle-database/
  - Oracle Lifetime Support Policy (Technology): https://www.oracle.com/assets/lsp-tech-chart-069290.pdf
  - Oracle Database FAQ: https://www.oracle.com/database/faq/
