---
id: STD-JAVA-001
title: Java and Spring Boot Architecture and Coding Conventions
domain: coding
layer: stack
stacks:
  - java-spring-boot
status: active
version: 1.1.0
severity: must
extends:
  - STD-ARCH-001
  - STD-ARCH-002
  - STD-CODE-001
  - STD-CODE-002
  - STD-API-001
  - STD-API-002
  - STD-SEC-001
applies_to:
  - java
  - spring-boot
  - backend
owner: java-guild
last_reviewed: 2026-12-22
enforcement_configs:
  - configs/java/checkstyle.xml
---

# STD-JAVA-001: Java and Spring Boot Architecture and Coding Conventions

## 1. Purpose & Context

This stack overlay concretizes Core Architecture, Coding, REST API, Error Handling, and Secrets standards for Java and Spring Boot services so applications remain modular, observable, testable, and resilient against common Spring DI and web-layer pitfalls.

## 2. Scope & Version Applicability

- **Applies to:** All Java + Spring Boot microservices, modular monoliths, and shared Spring starter libraries.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../VERSION-POLICY.md)):**
  - **Recommended Production:** Java **21 LTS** or **25 LTS** (subject to dependency compatibility) + **Spring Boot 4.x** (minimum Java 17; built on Spring Framework 7.x; validate ecosystem compatibility before upgrading to newest minor `4.2.0`).
  - **Legacy / Commercial Maintenance:** Spring Boot **3.5.x** (`3.5.16` was the final OSS release on `2026-06-25`; commercial/extended support only).
- **Version-Sensitive Notes:** `RestClient` requires Spring Boot `3.2+`; Jakarta EE (`jakarta.*`) namespace is mandatory on Spring Boot `3.x`/`4.x`; Java `record` DTOs require Java `17+`.
- **Out of scope:** Spring Data JPA/testing ([STD-JAVA-002](STD-JAVA-002-spring-data-jpa-and-testing.md)), Spring Security ([STD-JAVA-003](STD-JAVA-003-spring-security-authn-authz-and-audit.md)), and concurrency/JDBC/Maven-Gradle governance ([STD-JAVA-004](STD-JAVA-004-concurrency-jdbc-and-build-governance.md)).

## 3. Rules

- **R1 (`MUST`):** Use **constructor injection** exclusively for Spring beans (explicit constructors or Lombok `@RequiredArgsConstructor`). Field injection (`@Autowired` on fields) is prohibited in production code.
- **R2 (`MUST`):** Keep `@RestController` classes thin—delegate business logic to application/domain services, validate inputs via Jakarta Bean Validation (`@Valid`), bind request/response payloads to immutable Java `record` DTOs, and follow canonical URI/status/pagination contracts (adapting [STD-ARCH-001](../../core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md) R4 and [STD-API-001](../../core/api/STD-API-001-rest-design-and-versioning.md)). Never accept or return JPA `@Entity` types directly on REST endpoints.
- **R3 (`MUST`):** Centralize HTTP exception mapping in `@RestControllerAdvice` returning Spring's RFC 9457 `ProblemDetail` (`application/problem+json`) with stable `UPPER_SNAKE_CASE` `code` and `traceId` properties while redacting internal stack traces/SQL from external responses (adapting [STD-API-002](../../core/api/STD-API-002-api-error-contract-and-compatibility.md) R1–R4 and [STD-CODE-002](../../core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) R4).
- **R4 (`MUST`):** Bind external configuration using strongly typed, immutable `@ConfigurationProperties` records validated with `@Validated` rather than scattering `@Value` across business logic. Reference secrets exclusively via runtime environment placeholders ([STD-SEC-001](../../core/security/STD-SEC-001-secrets-and-configuration-security.md) R1, R2).
- **R5 (`MUST`):** Configure explicit connect and read timeout budgets on every `RestClient`, `WebClient`, or HTTP client bean, and configure Spring Boot Actuator with separated `/actuator/health/liveness` (no external DB/downstream checks) and `/actuator/health/readiness` probes without exposing sensitive details to unauthenticated callers (adapting [STD-ARCH-002](../../core/architecture/STD-ARCH-002-reliability-and-observability.md) R1, R5).
- **R6 (`MUST`):** Use SLF4J parameterized logging with structured JSON output and Micrometer/OpenTelemetry trace context in production; never use `System.out`/`System.err` or `e.printStackTrace()`.
- **R7 (`SHOULD`):** Organize code package-by-feature (`com.<org>.<service>.<feature>`) with package-private visibility for internal collaborators and enforce baseline complexity targets (method length `<= 50` lines, nesting `<= 3`, cyclomatic complexity `<= 12` per `configs/java/checkstyle.xml`, aligning with [STD-CODE-001](../../core/coding/STD-CODE-001-naming-readability-and-complexity.md) R5).
- **R8 (`SHOULD`):** Use `Optional<T>` strictly for return types—never for method parameters, bean fields, JPA entities, or DTO properties.

## 4. Examples

### Good

```java
@ConfigurationProperties(prefix = "payments.gateway")
@Validated
public record PaymentGatewayProperties(
    @NotBlank String baseUrl,
    @NotNull Duration connectTimeout,
    @NotNull Duration readTimeout) {}

@RestController
@RequestMapping("/api/v1/customer-orders")
public class OrderController {
  private final OrderApplicationService orderService;

  public OrderController(OrderApplicationService orderService) {
    this.orderService = orderService;
  }

  @PostMapping
  public ResponseEntity<OrderResponse> create(
      @RequestHeader("Idempotency-Key") @NotBlank String idempotencyKey,
      @Valid @RequestBody CreateOrderRequest request) {
    OrderResponse created = orderService.createOrder(idempotencyKey, request);
    return ResponseEntity.created(URI.create("/api/v1/customer-orders/" + created.id())).body(created);
  }
}
```

### Bad

```java
@RestController
public class OrderController {
  @Autowired
  private OrderRepository repo; // Violates R1 (field injection) & R2 (controller -> repo shortcut)

  @PostMapping("/createOrder")
  public OrderEntity create(@RequestBody OrderEntity entity) { // Violates R2 (exposes JPA @Entity)
    System.out.println("Saving order"); // Violates R6
    return repo.save(entity);
  }
}
```

## 5. Verification & Enforcement

- **Automated / CI:** Checkstyle ([configs/java/checkstyle.xml](../../../configs/java/checkstyle.xml)) enforcing method length `<= 50`, nesting `<= 3`, cyclomatic complexity `<= 12`, zero `System.out`/`printStackTrace`, zero empty catches; ArchUnit rules banning `@Autowired` fields and Controller-to-Repository dependencies.
- **Code Review / AI Check:** Verify constructor injection, `record` DTO isolation, `@RestControllerAdvice` `ProblemDetail` mapping, typed `@ConfigurationProperties`, explicit HTTP client timeouts, and Actuator liveness/readiness isolation.
- **Acceptance Criteria:**
  - **PASS:** Zero `@Autowired` fields in production source (R1); controllers use `@Valid` + `record` DTOs without exposing `@Entity` (R2); `@RestControllerAdvice` returns RFC 9457 `ProblemDetail` with `UPPER_SNAKE_CASE` `code` and `traceId` (R3); configs use `@ConfigurationProperties` + `@Validated` (R4); all HTTP clients define connect/read timeouts and liveness probe excludes external DBs (R5); Checkstyle passes with 0 errors (R6, R7).
  - **FAIL:** Any field `@Autowired`, JPA `@Entity` returned by a controller, uncaught raw exception leaking stack traces externally, unbounded HTTP client timeout, `System.out`/`printStackTrace`, or failing Checkstyle check.

## 6. References

- Extends: [STD-ARCH-001](../../core/architecture/STD-ARCH-001-modularity-and-dependency-boundaries.md), [STD-ARCH-002](../../core/architecture/STD-ARCH-002-reliability-and-observability.md), [STD-CODE-001](../../core/coding/STD-CODE-001-naming-readability-and-complexity.md), [STD-CODE-002](../../core/coding/STD-CODE-002-error-handling-and-defensive-boundaries.md), [STD-API-001](../../core/api/STD-API-001-rest-design-and-versioning.md), [STD-API-002](../../core/api/STD-API-002-api-error-contract-and-compatibility.md), [STD-SEC-001](../../core/security/STD-SEC-001-secrets-and-configuration-security.md)
- Version Policy: [VERSION-POLICY.md](../VERSION-POLICY.md)
- Related Stack Standards: [STD-JAVA-002](STD-JAVA-002-spring-data-jpa-and-testing.md), [STD-JAVA-003](STD-JAVA-003-spring-security-authn-authz-and-audit.md), [STD-JAVA-004](STD-JAVA-004-concurrency-jdbc-and-build-governance.md)
- Enforcement Config: [configs/java/checkstyle.xml](../../../configs/java/checkstyle.xml)
- Official Sources: [Spring Boot System Requirements](https://docs.spring.io/spring-boot/system-requirements.html), [Spring Boot Supported Versions](https://github.com/spring-projects/spring-boot/wiki/Supported-Versions), [Oracle Java SE Support Roadmap](https://www.oracle.com/java/technologies/java-se-support-roadmap.html)
