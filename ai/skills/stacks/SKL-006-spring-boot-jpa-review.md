---
id: SKL-006
name: spring-boot-jpa-review
description: Reviews Java Spring Boot services across architecture, JPA/transactions, Spring Security/audit, concurrency/Virtual Threads, HikariCP/JDBC, and Maven/Gradle builds.
layer: stack
stacks:
  - java-spring-boot
status: active
version: 1.1.0
standards_referenced:
  - STD-JAVA-001
  - STD-JAVA-002
  - STD-JAVA-003
  - STD-JAVA-004
  - STD-ARCH-001
  - STD-DB-002
  - STD-TEST-002
inputs:
  - Java Spring Boot source files, security configs, entities, repositories, application.yml, pom.xml/build.gradle, or PR diff
outputs:
  - Prioritized Spring Boot review findings tagged [blocking] / [suggestion] / [nit] citing STD-JAVA-001..004
triggers:
  - review spring boot code
  - check JPA and transactions
  - audit java service
owner: java-guild
---

# SKL-006: Java Spring Boot Comprehensive Review

## 1. Objective

Detect Spring Boot architecture, JPA, security, concurrency, JDBC, and build anti-patterns before merge against `STD-JAVA-001`, `STD-JAVA-002`, `STD-JAVA-003`, and `STD-JAVA-004`.

## 2. Applicability & Prerequisites

- **Primary Agents:** `AGT-008` (`code-reviewer`), `AGT-006` (`security-reviewer` for `STD-JAVA-003`); self-check by `AGT-003` (`backend-developer`).
- **Version Context:** Reference `standards/stacks/VERSION-POLICY.md` (Java 21/25 LTS + Spring Boot 4.x recommended; Java 17 min; Spring Boot 3.5.x commercial/legacy only).

## 3. Procedure

1. **DI, Web & Observability (`STD-JAVA-001`):** Flag field `@Autowired`, Controller-to-Repository calls, exposed JPA `@Entity` payloads, missing `@Valid`/`record` DTOs, non-RFC-9457 error handling, scattered `@Value` configs, unbounded HTTP client timeouts, `System.out`/`printStackTrace`, or Actuator liveness checks querying external DBs.
2. **JPA, Transactions & Testing (`STD-JAVA-002`):** Verify `open-in-view=false`, `ddl-auto=validate`, `FetchType.LAZY` on `@ManyToOne`/`@OneToOne`, N+1 protection, no Lombok `@Data` on `@Entity`, `@Transactional` on service boundaries (`readOnly = true` on reads, zero remote HTTP calls inside), parameterized queries, injected `Clock`, `@WebMvcTest`, and real-engine Testcontainers (no H2 production-SQL substitutes).
3. **Spring Security & Audit (`STD-JAVA-003`):** Verify Lambda-DSL `SecurityFilterChain` with `.anyRequest().authenticated()`, JWT `alg`/`iss`/`aud`/`exp`/`nbf` validators, `@EnableMethodSecurity` + `@PreAuthorize` ownership checks, safe CSRF/CORS, RFC 9457 `401`/`403` handlers, segregated audit event emission, and negative security tests.
4. **Concurrency, JDBC & Build (`STD-JAVA-004`):** Flag unbounded `@Async` executors, missing MDC/trace `TaskDecorator` or `AsyncUncaughtExceptionHandler`, Java 21 `synchronized` I/O virtual-thread pinning, untuned HikariCP (`connection-timeout`/`maximum-pool-size`), unbatched large JDBC writes, missing `./mvnw`/`./gradlew`, or dynamic/`-SNAPSHOT` release dependencies.

## 4. Output Contract

List findings by severity (`[blocking]`, `[suggestion]`, `[nit]`) with `file:line`, exact `STD-JAVA-00X (Rn)` citation, failure mode, and concrete fix.

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** Constructor-injected service, `record` DTOs, `open-in-view=false`, default-deny `SecurityFilterChain`, bounded `ThreadPoolTaskExecutor`, and Testcontainers IT -> `APPROVE`.
- **Negative scenario:** `@Autowired` field + HTTP call inside `@Transactional` + `.anyRequest().permitAll()` -> `[blocking]` citing `STD-JAVA-001 R1`, `STD-JAVA-002 R3`, `STD-JAVA-003 R1`.
