---
id: SKL-006
name: spring-boot-jpa-review
description: Reviews Java Spring Boot services for DI patterns, DTO isolation, ProblemDetail errors, JPA lazy/N+1 safety, transaction scope, and Testcontainers usage.
layer: stack
stacks:
  - java-spring-boot
status: active
version: 1.0.0
standards_referenced:
  - STD-JAVA-001
  - STD-JAVA-002
  - STD-ARCH-001
  - STD-DB-002
  - STD-TEST-002
inputs:
  - Java Spring Boot source files, entities, repositories, application.yml, or PR diff
outputs:
  - Spring Boot & JPA review findings tagged [blocking] / [suggestion] / [nit] citing STD-JAVA-001 and STD-JAVA-002
triggers:
  - review spring boot code
  - check JPA and transactions
  - audit java service
owner: java-guild
---

# SKL-006: Java Spring Boot & JPA Review

## 1. Objective

Detect Spring Boot and JPA anti-patterns before merge by auditing code and configuration against `STD-JAVA-001` and `STD-JAVA-002`.

## 2. Procedure

1. **DI & Layering (`STD-JAVA-001 R1, R2`):** Flag field `@Autowired`, controllers directly calling repositories, missing `@Valid`, or JPA `@Entity` objects returned/accepted directly on REST endpoints.
2. **Error & Config Hygiene (`STD-JAVA-001 R3–R6`):** Verify `@RestControllerAdvice` emits RFC 9457 `ProblemDetail`, external configs use `@ConfigurationProperties` + `@Validated`, HTTP clients configure explicit connect/read timeouts, and logging uses SLF4J (no `System.out`/`printStackTrace`).
3. **JPA Configuration & Fetch Safety (`STD-JAVA-002 R1, R2, R6`):** Check `spring.jpa.open-in-view=false`, `ddl-auto=validate`, `FetchType.LAZY` on `@ManyToOne`/`@OneToOne`, absence of Lombok `@Data` on `@Entity`, and protection against N+1 queries via `@EntityGraph`/`JOIN FETCH`/DTO projections.
4. **Transaction Boundaries (`STD-JAVA-002 R3, R4`):** Verify `@Transactional` sits on application services (with `readOnly = true` on reads), no outbound HTTP/RPC calls execute inside open transactions, and all JPQL/native queries are parameterized.
5. **Testing Strategy (`STD-JAVA-002 R5, R7`):** Confirm plain unit tests inject `Clock`, controllers use `@WebMvcTest`, persistence/migrations test against real database engines via Testcontainers (not H2 substitutes), and ArchUnit rules cover new packages.

## 3. Output Format

List findings by severity (`[blocking]`, `[suggestion]`, `[nit]`) with `file:line`, cited rule (e.g., `STD-JAVA-002 R3`), failure mode (e.g., N+1 query or connection pool starvation), and exact fix.
