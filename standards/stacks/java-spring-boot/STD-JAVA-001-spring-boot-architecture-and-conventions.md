---
id: STD-JAVA-001
title: Java and Spring Boot Architecture and Coding Conventions
domain: coding
layer: stack
stacks:
  - java-spring-boot
status: active
version: 1.0.0
severity: must
extends:
  - STD-ARCH-001
  - STD-ARCH-002
  - STD-CODE-001
  - STD-CODE-002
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

This stack overlay concretizes Core Architecture, Coding, API Error, and Security standards for Java (17/21 LTS) and Spring Boot (3.x) services so services remain modular, testable, observable, and safe from common framework pitfalls.

## 2. Scope

- **Applies to:** All Java + Spring Boot microservices, modular monoliths, and shared Spring starter libraries.
- **Out of scope:** Persistence, JPA, and Spring test-slice specifics (covered in `STD-JAVA-002`).

## 3. Rules

- **R1 (`MUST`):** Use **constructor injection** exclusively for Spring beans (via explicit constructors or Lombok `@RequiredArgsConstructor`). Field injection (`@Autowired` on fields) is prohibited in production code.
- **R2 (`MUST`):** Keep `@RestController` classes thin—delegate all business rules to application/domain services, validate inputs with Jakarta Bean Validation (`@Valid`), and bind request/response payloads to immutable Java `record` DTOs (never expose JPA `@Entity` classes directly, refining `STD-ARCH-001 R4`).
- **R3 (`MUST`):** Centralize HTTP error mapping in a `@RestControllerAdvice` handler returning Spring's RFC 9457 `ProblemDetail` (`application/problem+json`) with stable domain `code` and `traceId` properties (refining `STD-API-002 R1`).
- **R4 (`MUST`):** Bind external configuration through strongly typed `@ConfigurationProperties` records/classes validated with `@Validated` rather than scattering `@Value` annotations across business classes. Reference secrets via environment placeholders only (`STD-SEC-001 R1`).
- **R5 (`MUST`):** Configure explicit connect and read timeouts on all `RestClient`, `WebClient`, `Feign`, or HTTP client beans (refining `STD-ARCH-002 R1`). Never rely on framework infinite defaults.
- **R6 (`MUST`):** Use SLF4J parameterized logging (`log.warn("...", arg)`) with structured JSON output and Micrometer/OpenTelemetry trace context in production. Never use `System.out.println` or `e.printStackTrace()`.
- **R7 (`SHOULD`):** Prefer package-by-feature organization (`com.org.service.<feature>`) with package-private visibility for internal collaborators to reinforce `STD-ARCH-001`.
- **R8 (`SHOULD`):** Use `Optional<T>` only for return types that may legitimately be absent—never as method parameters, entity fields, or DTO properties.

## 4. Examples

### Good

```java
@RestController
@RequestMapping("/api/v1/customer-orders")
public class OrderController {
  private final OrderApplicationService orderService;

  public OrderController(OrderApplicationService orderService) {
    this.orderService = orderService;
  }

  @PostMapping
  public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest request) {
    OrderResponse created = orderService.createOrder(request);
    return ResponseEntity.created(URI.create("/api/v1/customer-orders/" + created.id())).body(created);
  }
}
```

### Bad

```java
@RestController
public class OrderController {
  @Autowired
  private OrderRepository repo; // Field injection + controller accessing persistence directly (violates R1, R2)

  @PostMapping("/createOrder")
  public OrderEntity create(@RequestBody OrderEntity entity) { // Leaks JPA entity (violates R2)
    System.out.println("Saving order"); // Violates R6
    return repo.save(entity);
  }
}
```

## 5. Verification & Enforcement

- **Automated / CI:** Checkstyle (`configs/java/checkstyle.xml`), Spotless formatting, and ArchUnit fitness tests banning `@Autowired` fields, `System.out`, and Controller-to-Repository shortcuts.
- **Code Review / AI Check:** Verify constructor injection, DTO isolation, `@RestControllerAdvice` RFC 9457 handling, HTTP client timeouts, and typed `@ConfigurationProperties`.

## 6. References

- Extends: `STD-ARCH-001`, `STD-ARCH-002`, `STD-CODE-001`, `STD-CODE-002`, `STD-API-002`, `STD-SEC-001`
- Related Stack Standards: `STD-JAVA-002`
- Enforcement Config: [configs/java/checkstyle.xml](../../../configs/java/checkstyle.xml)
