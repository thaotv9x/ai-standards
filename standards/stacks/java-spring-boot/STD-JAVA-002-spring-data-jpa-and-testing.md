---
id: STD-JAVA-002
title: Spring Data JPA, Transactions, and Testing Standards
domain: testing
layer: stack
stacks:
  - java-spring-boot
status: active
version: 1.1.0
severity: must
extends:
  - STD-DB-001
  - STD-DB-002
  - STD-SEC-002
  - STD-TEST-001
  - STD-TEST-002
applies_to:
  - java
  - spring-boot
  - jpa
  - transactions
  - testing
owner: java-guild
last_reviewed: 2026-12-22
---

# STD-JAVA-002: Spring Data JPA, Transactions, and Testing Standards

## 1. Purpose & Context

Misconfigured JPA fetch strategies, Open-Session-in-View (`OSIV`), broad `@Transactional` scopes, and H2-only test suites routinely cause N+1 query storms, connection pool exhaustion, and SQL dialect mismatches in production. This overlay sets verifiable Spring Data persistence and testing defaults.

## 2. Scope & Version Applicability

- **Applies to:** All Spring Boot services using Spring Data JPA / Hibernate, Flyway or Liquibase migrations, and JUnit 5 test suites.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../VERSION-POLICY.md)):**
  - **Recommended Production:** Java **21/25 LTS** + **Spring Boot 4.x** (Spring Framework `7.x`, Hibernate ORM `7.x` / Jakarta Persistence `3.2`).
  - **Legacy / Commercial Maintenance:** Spring Boot **3.5.x** (Hibernate ORM `6.x` / Jakarta Persistence `3.1`; final OSS release `3.5.16`).
- **Out of scope:** Engine-specific DDL tuning (see `standards/stacks/database/`) and HikariCP/JDBC batching ([STD-JAVA-004](STD-JAVA-004-concurrency-jdbc-and-build-governance.md)).

## 3. Rules

- **R1 (`MUST`):** Set `spring.jpa.open-in-view=false` and `spring.jpa.hibernate.ddl-auto=validate` in all shared and production profiles; evolve schemas exclusively via Flyway or Liquibase forward-only migrations (adapting [STD-DB-002](../../core/database/STD-DB-002-migrations-and-transactions.md) R1).
- **R2 (`MUST`):** Declare `FetchType.LAZY` explicitly on all `@ManyToOne` and `@OneToOne` JPA associations (matching `@OneToMany` defaults). Prevent N+1 queries on collection/list endpoints via `@EntityGraph`, `JOIN FETCH`, or read-only DTO/interface projections.
- **R3 (`MUST`):** Place `@Transactional` on application service boundaries (never on controllers) and mark read-only queries `@Transactional(readOnly = true)`. Never invoke remote HTTP calls, external RPCs, or blocking message waits inside an open `@Transactional` boundary (adapting [STD-DB-002](../../core/database/STD-DB-002-migrations-and-transactions.md) R5).
- **R4 (`MUST`):** Bind all JPQL, Criteria, and native query inputs using named/positional parameters (`:param`); never concatenate untrusted input into query strings (adapting [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R3).
- **R5 (`MUST`):** Structure JUnit 5 test suites across Spring test slices (adapting [STD-TEST-001](../../core/testing/STD-TEST-001-test-strategy-and-pyramid.md) and [STD-TEST-002](../../core/testing/STD-TEST-002-test-determinism-and-data-isolation.md)):
  - Plain unit tests (zero Spring context) for domain/service logic with injected `java.time.Clock`.
  - `@WebMvcTest` for controller input validation, serialization, AuthZ, and RFC 9457 error responses.
  - `@DataJpaTest` / integration tests backed by **Testcontainers** running the real target database engine (never substitute H2 in-memory mode to validate production SQL or Flyway/Liquibase migrations).
- **R6 (`SHOULD`):** Avoid Lombok `@Data` and `@EqualsAndHashCode` on `@Entity` classes (triggers unintended lazy loading and breaks `Set` identity across persistence states); use explicit natural/business keys or proxy-safe `equals`/`hashCode` and `@Version` optimistic locking on contended entities.
- **R7 (`SHOULD`):** Include an ArchUnit test suite verifying layer boundaries, constructor injection, and naming rules from [STD-JAVA-001](STD-JAVA-001-spring-boot-architecture-and-conventions.md).

## 4. Examples

### Good

```java
@Service
public class OrderQueryService {
  private final OrderRepository orderRepository;

  public OrderQueryService(OrderRepository orderRepository) {
    this.orderRepository = orderRepository;
  }

  @Transactional(readOnly = true)
  public Page<OrderSummaryView> listByCustomer(Long customerId, Pageable pageable) {
    return orderRepository.findSummariesByCustomerId(customerId, pageable);
  }
}
```

```java
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class OrderRepositoryIT {
  @Container
  @ServiceConnection
  static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");
}
```

### Bad

```java
@Transactional
public OrderResponse placeOrder(CreateOrderRequest req) {
  Order saved = orderRepository.save(toEntity(req));
  paymentHttpClient.charge(saved.getId()); // Violates R3: holds DB transaction open across HTTP I/O
  return toResponse(saved);
}
```

## 5. Verification & Enforcement

- **Automated / CI:** Config check verifying `open-in-view: false` and `ddl-auto: validate` in production/staging configs; JUnit 5 + Testcontainers + ArchUnit execution in CI; query-count assertions on list integration tests to detect N+1 regressions.
- **Code Review / AI Check:** Flag eager JPA associations, Lombok `@Data` on `@Entity`, external I/O inside `@Transactional`, string-concatenated JPQL/SQL, H2 substitutions for DB tests, and direct `Instant.now()` calls inside unit-tested services.
- **Acceptance Criteria:**
  - **PASS:** `open-in-view=false` and `ddl-auto=validate` configured for non-local profiles (R1); all `@ManyToOne`/`@OneToOne` use `FetchType.LAZY` and list queries avoid N+1 (R2); `@Transactional` stays on service boundaries with `readOnly = true` for reads and zero remote I/O (R3); all queries are parameterized (R4); tests use injected `Clock`, `@WebMvcTest`, and real-engine Testcontainers (R5).
  - **FAIL:** `ddl-auto: update/create` in shared/prod config, `open-in-view: true`, remote HTTP call inside `@Transactional`, unparameterized JPQL/native SQL, or H2 used in place of target DB engine for migration tests.

## 6. References

- Extends: [STD-DB-001](../../core/database/STD-DB-001-schema-design-and-naming.md), [STD-DB-002](../../core/database/STD-DB-002-migrations-and-transactions.md), [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-TEST-001](../../core/testing/STD-TEST-001-test-strategy-and-pyramid.md), [STD-TEST-002](../../core/testing/STD-TEST-002-test-determinism-and-data-isolation.md)
- Version Policy: [VERSION-POLICY.md](../VERSION-POLICY.md)
- Related Stack Standards: [STD-JAVA-001](STD-JAVA-001-spring-boot-architecture-and-conventions.md), [STD-JAVA-003](STD-JAVA-003-spring-security-authn-authz-and-audit.md), [STD-JAVA-004](STD-JAVA-004-concurrency-jdbc-and-build-governance.md)
- Official Sources: [Spring Boot Data Access Documentation](https://docs.spring.io/spring-boot/reference/data/sql.html), [Spring Boot Testcontainers Support](https://docs.spring.io/spring-boot/reference/testing/testcontainers.html)
