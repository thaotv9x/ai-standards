---
id: STD-JAVA-004
title: Java Concurrency, Async Execution, JDBC Performance, and Build Governance
domain: architecture
layer: stack
stacks:
  - java-spring-boot
status: active
version: 1.0.0
severity: must
extends:
  - STD-ARCH-002
  - STD-CODE-002
  - STD-DB-002
  - STD-SE-003
applies_to:
  - java
  - spring-boot
  - concurrency
  - jdbc
  - maven
  - gradle
owner: java-guild
last_reviewed: 2026-12-22
---

# STD-JAVA-004: Java Concurrency, Async Execution, JDBC Performance, and Build Governance

## 1. Purpose & Context

Unbounded async executors, lost MDC trace context across threads, virtual-thread pinning hazards, misconfigured HikariCP pools, unbatched JDBC writes, and unpinned Maven/Gradle toolchains cause severe production saturation and non-reproducible Java builds. This overlay defines Java/Spring-specific runtime concurrency, JDBC, and build-tool rules without duplicating general CI/CD policy in `STD-SE-003`.

## 2. Scope & Version Applicability

- **Applies to:** All Java + Spring Boot services performing async/concurrent work, JDBC/HikariCP persistence, and Maven or Gradle builds.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../VERSION-POLICY.md)):**
  - **Java:** Java **21 LTS** or **25 LTS** recommended (Java 17 minimum for Spring Boot 4.x).
  - **Spring Boot & Build Tools:** Spring Boot **4.2.0** requires Spring Framework `7.1.0+`, **Maven `>= 3.6.3`**, or **Gradle `>= 8.14` / `9.x`**.
- **Version-Sensitive Notes:**
  - Virtual Threads (`spring.threads.virtual.enabled=true`) require **Java 21+** and Spring Boot `3.2+`/`4.x`.
  - Carrier-thread pinning during `synchronized` blocks was substantially mitigated in **Java 24/25 (JEP 491)**, but remains an active risk on **Java 21 LTS** (prefer `ReentrantLock` around blocking I/O on Java 21) and never removes the need to bound downstream concurrency (DB pools, external APIs).
- **Out of scope:** General CI/CD pipeline principles ([STD-SE-003](../../core/software-engineering/STD-SE-003-ci-cd-and-build-reproducibility.md)) and JPA fetch/test slices ([STD-JAVA-002](STD-JAVA-002-spring-data-jpa-and-testing.md)).

## 3. Rules

- **R1 (`MUST`):** Configure explicit **bounded executors** (`ThreadPoolTaskExecutor` with bounded `corePoolSize`, `maxPoolSize`, `queueCapacity`, and an explicit `RejectedExecutionHandler`) for all `@Async` and background task execution. Never rely on Spring's default unbounded `SimpleAsyncTaskExecutor` or `Executors.newCachedThreadPool()` for platform threads.
- **R2 (`MUST`):** Propagate observability/security context (SLF4J MDC, Micrometer/OpenTelemetry `ContextSnapshot`) across async boundaries via a `TaskDecorator` (or Micrometer context propagation) and register an `AsyncUncaughtExceptionHandler` so background failures are logged structurally and never silently dropped (adapting [STD-ARCH-002](../../core/architecture/STD-ARCH-002-reliability-and-observability.md) R2, R3 and [STD-CODE-002](../../core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) R2).
- **R3 (`MUST`):** When enabling **Virtual Threads** (`Java 21+`):
  - Bound concurrent access to scarce resources (database connections, rate-limited downstream APIs) using HikariCP pool limits or explicit semaphores/bulkheads—never assume virtual threads scale downstream capacity infinitely.
  - On **Java 21 LTS**, avoid performing blocking I/O inside `synchronized` blocks (use `ReentrantLock`) and audit pinning via `-Djdk.tracePinnedThreads=short` or JFR `jdk.VirtualThreadPinned` events.
- **R4 (`MUST`):** Tune **HikariCP** explicitly for every service: set realistic `maximum-pool-size` aligned with database connection budgets, explicit `connection-timeout` (e.g., `<= 5s`), `max-lifetime` shorter than database/proxy idle timeouts, and enable `leak-detection-threshold` in staging/non-prod (adapting [STD-ARCH-002](../../core/architecture/STD-ARCH-002-reliability-and-observability.md) R1 and [STD-DB-002](../../core/database/STD-DB-002-migrations-and-transactions.md) R5).
- **R5 (`MUST`):** Use **JDBC batching** (`JdbcClient`/`JdbcTemplate.batchUpdate` or Hibernate `hibernate.jdbc.batch_size` + `order_inserts` + `order_updates` with non-`IDENTITY` or sequence-pooled generators) for bulk inserts/updates exceeding ~100 rows rather than row-by-row round-trips (adapting [STD-DB-002](../../core/database/STD-DB-002-migrations-and-transactions.md) R6).
- **R6 (`MUST`):** Enforce Java-specific **Maven/Gradle build reproducibility** (adapting [STD-SE-003](../../core/software-engineering/STD-SE-003-ci-cd-and-build-reproducibility.md) R1, R2):
  - Commit and execute via repository wrappers (`./mvnw` or `./gradlew`) pinned to exact supported versions.
  - Align versions via Spring Boot BOM / parent POM (`spring-boot-dependencies`) and ban `-SNAPSHOT` or dynamic range dependencies (`[1.0,)`, `latest.release`, `+`) on release branches via `maven-enforcer-plugin` or Gradle dependency locking (`--write-locks` / `verification-metadata.xml`).
- **R7 (`SHOULD`):** Configure graceful shutdown (`server.shutdown=graceful` with explicit `spring.lifecycle.timeout-per-shutdown-phase`) and ensure custom executors wait for in-flight tasks on shutdown (`setWaitForTasksToCompleteOnShutdown(true)`).

## 4. Examples

### Good

```java
@Configuration
@EnableAsync
public class AsyncConfig implements AsyncConfigurer {
  @Bean(name = "notificationExecutor")
  public Executor notificationExecutor() {
    ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
    executor.setCorePoolSize(4);
    executor.setMaxPoolSize(8);
    executor.setQueueCapacity(100);
    executor.setThreadNamePrefix("notify-");
    executor.setTaskDecorator(runnable -> ContextSnapshotFactory.builder().build().captureAll().wrap(runnable));
    executor.setRejectedExecutionHandler(new ThreadPoolExecutor.CallerRunsPolicy());
    executor.setWaitForTasksToCompleteOnShutdown(true);
    executor.setAwaitTerminationSeconds(15);
    executor.initialize();
    return executor;
  }
}
```

### Bad

```java
@EnableAsync // Violates R1 & R2: uses unbounded default executor, drops MDC traceId and uncaught errors
@Service
public class ReportService {
  @Async
  public void generateHeavyReport(Long id) { /* unbounded thread spawning, lost trace context */ }
}
```

## 5. Verification & Enforcement

- **Automated / CI:** Maven Enforcer (`banDynamicVersions`, `requireJavaVersion`) or Gradle dependency locking/verification checks in CI; HikariCP configuration tests verifying explicit `connection-timeout` and bounded `maximum-pool-size`; integration tests asserting MDC `traceId` preservation inside `@Async` tasks and JFR pinning checks when Virtual Threads are enabled.
- **Code Review / AI Check:** Flag raw `@EnableAsync` without bounded `TaskExecutor`, missing `TaskDecorator`/`AsyncUncaughtExceptionHandler`, `synchronized` around I/O on Java 21 virtual threads, row-by-row bulk JDBC loops, and `-SNAPSHOT`/dynamic Maven/Gradle versions.
- **Acceptance Criteria:**
  - **PASS:** Every async executor is bounded with explicit rejection policy (R1); MDC/trace context propagates and uncaught async errors are logged (R2); virtual-thread services bound downstream concurrency and check Java 21 pinning (R3); HikariCP defines pool size and `connection-timeout` (R4); bulk writes use JDBC batching (R5); `./mvnw` or `./gradlew` is committed and dynamic/SNAPSHOT versions are blocked in CI (R6).
  - **FAIL:** Unbounded async executor, lost trace context in async logs, unpinned/dynamic Maven/Gradle dependencies on release builds, missing HikariCP timeout bounds, or row-by-row bulk write loops over large datasets.

## 6. References

- Extends: [STD-ARCH-002](../../core/architecture/STD-ARCH-002-reliability-and-observability.md), [STD-CODE-002](../../core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md), [STD-DB-002](../../core/database/STD-DB-002-migrations-and-transactions.md), [STD-SE-003](../../core/software-engineering/STD-SE-003-ci-cd-and-build-reproducibility.md)
- Version Policy: [VERSION-POLICY.md](../VERSION-POLICY.md)
- Related Stack Standards: [STD-JAVA-001](STD-JAVA-001-spring-boot-architecture-and-conventions.md), [STD-JAVA-002](STD-JAVA-002-spring-data-jpa-and-testing.md)
- Official Sources: [Spring Boot System Requirements](https://docs.spring.io/spring-boot/system-requirements.html), [Spring Boot Virtual Threads](https://docs.spring.io/spring-boot/reference/features/task-execution-and-scheduling.html), [HikariCP Configuration](https://github.com/brettwooldridge/HikariCP)
