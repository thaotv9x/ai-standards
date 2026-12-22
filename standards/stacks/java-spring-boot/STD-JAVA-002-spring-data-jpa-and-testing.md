---
id: STD-JAVA-002
title: Spring Data JPA, Transactions, and Testing Standards
domain: testing
layer: stack
stacks:
  - java-spring-boot
status: active
version: 1.0.0
severity: must
extends:
  - STD-DB-001
  - STD-DB-002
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

Misconfigured JPA fetch strategies, Open-Session-in-View (`OSIV`), broad `@Transactional` scopes, and H2-only test suites routinely cause N+1 query storms, connection pool exhaustion, and dialect mismatches in production. This overlay sets strict defaults for Spring Data persistence and testing.

## 2. Scope

- **Applies to:** All Spring Boot services using Spring Data JPA / JDBC, Flyway/Liquibase, and JUnit 5 test suites.
- **Out of scope:** Database engine-specific DDL tuning (covered in `standards/stacks/database/<engine>/`).

## 3. Rules

- **R1 (`MUST`):** Disable `spring.jpa.open-in-view=false` and set `spring.jpa.hibernate.ddl-auto=validate` in all shared and production profiles; manage schema evolution exclusively via Flyway or Liquibase (`STD-DB-002 R1`).
- **R2 (`MUST`):** Default all JPA `@ManyToOne` and `@OneToOne` associations to `FetchType.LAZY` (matching `@OneToMany`). Prevent N+1 queries explicitly using `@EntityGraph`, `JOIN FETCH`, or read-only DTO/interface projections.
- **R3 (`MUST`):** Place `@Transactional` on application service boundaries—not on controllers or repositories—and mark query-only methods `@Transactional(readOnly = true)`. Never invoke remote HTTP calls or message waits inside an open `@Transactional` method (`STD-DB-002 R5`).
- **R4 (`MUST`):** Use parameterized JPQL/Criteria/native queries (`:param`); never concatenate user input into query strings (`STD-SEC-002 R3`).
- **R5 (`MUST`):** Use JUnit 5 with appropriate Spring test slices:
  - Plain unit tests (no Spring context) for domain and service logic with injected `java.time.Clock` (`STD-TEST-002 R2`).
  - `@WebMvcTest` for controller validation, serialization, AuthZ, and RFC 9457 error contracts.
  - `@DataJpaTest` / integration tests backed by **Testcontainers** running the real target database engine—do not rely on H2 in-memory mode to validate production SQL or migrations.
- **R6 (`SHOULD`):** Avoid Lombok `@Data` on `@Entity` classes (breaks lazy loading and `equals`/`hashCode` across persistence states); implement entity identity explicitly or use business keys.
- **R7 (`SHOULD`):** Include an ArchUnit test suite enforcing layer boundaries and naming conventions from `STD-JAVA-001`.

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
  public Page<OrderSummaryDto> listByCustomer(Long customerId, Pageable pageable) {
    return orderRepository.findSummariesByCustomerId(customerId, pageable);
  }
}
```

### Bad

```java
@Transactional
public OrderResponse placeOrder(CreateOrderRequest req) {
  Order saved = orderRepository.save(toEntity(req));
  paymentHttpClient.charge(saved.getId()); // Holds DB transaction open across HTTP call (violates R3)
  return toResponse(saved);
}
```

## 5. Verification & Enforcement

- **Automated / CI:** Verify `open-in-view=false` and `ddl-auto=validate` in `application.yml`; run JUnit 5 + Testcontainers + ArchUnit in GitHub Actions; enable SQL statement count assertions in integration tests for list endpoints.
- **Code Review / AI Check:** Flag eager JPA associations, `@Data` on entities, external I/O inside `@Transactional`, H2 substitutions for production DB tests, and `Instant.now()` inside untestable services.

## 6. References

- Extends: `STD-DB-001`, `STD-DB-002`, `STD-TEST-001`, `STD-TEST-002`
- Related Stack Standards: `STD-JAVA-001`
