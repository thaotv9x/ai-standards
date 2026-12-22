---
id: STD-JAVA-003
title: Spring Security, Authentication, Authorization, and Audit Integration
domain: security
layer: stack
stacks:
  - java-spring-boot
status: active
version: 1.0.0
severity: must
extends:
  - STD-SEC-001
  - STD-SEC-002
  - STD-SEC-003
  - STD-API-002
  - STD-TEST-001
applies_to:
  - java
  - spring-boot
  - spring-security
  - authn
  - authz
  - audit-logging
owner: java-guild
last_reviewed: 2026-12-22
---

# STD-JAVA-003: Spring Security, Authentication, Authorization, and Audit Integration

## 1. Purpose & Context

Misconfigured Spring Security filter chains, overly permissive CORS/CSRF settings, unvalidated JWT claims, and missing object-level authorization checks expose backend services to broken access control and data breaches. This overlay adapts Core Security, Privacy/Audit, and API Error standards to Spring Security.

## 2. Scope & Version Applicability

- **Applies to:** All Java + Spring Boot HTTP services, API gateways, and BFF backends using Spring Security.
- **Supported Versions (verified `2026-12-22`, see [VERSION-POLICY.md](../VERSION-POLICY.md)):**
  - **Recommended Production:** Java **21/25 LTS** + **Spring Boot 4.x** (Spring Security `7.x`).
  - **Legacy / Commercial Maintenance:** Spring Boot **3.5.x** (Spring Security `6.x`; final OSS release `3.5.16`).
- **Version-Sensitive Notes:** Lambda-DSL `SecurityFilterChain` bean configuration is mandatory across Spring Security `6.x`/`7.x` (`WebSecurityConfigurerAdapter` was removed in Spring Security 6).
- **Out of scope:** General Spring MVC conventions ([STD-JAVA-001](STD-JAVA-001-spring-boot-architecture-and-conventions.md)) and generic secrets/OWASP policy ([STD-SEC-001](../../core/security/STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md)).

## 3. Rules

- **R1 (`MUST`):** Configure HTTP security via explicit `SecurityFilterChain` beans using the Lambda DSL with **default-deny** authorization (`.anyRequest().authenticated()`). Explicitly allowlist only intentionally public routes (e.g., `/actuator/health/live`, public auth endpoints) (adapting [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R1).
- **R2 (`MUST`):** For OAuth2/JWT Resource Servers (`oauth2ResourceServer`), configure `JwtDecoder` with an explicit algorithm allowlist (e.g., `RS256`/`ES256`, rejecting `none`/unexpected `alg`), trusted `jwk-set-uri` or issuer metadata, and `DelegatingOAuth2TokenValidator` validating `iss`, `aud`, `exp`, and `nbf` (adapting [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md) R4).
- **R3 (`MUST`):** Enable method-level security (`@EnableMethodSecurity`) and enforce both role/scope checks and object-level ownership (IDOR prevention) via `@PreAuthorize` or explicit domain authorization services rather than relying solely on URL patterns.
- **R4 (`MUST`):** Configure CSRF and CORS safely:
  - Keep CSRF protection **enabled** for browser cookie-authenticated sessions; disable CSRF **only** on strictly stateless bearer-token APIs (`SessionCreationPolicy.STATELESS`).
  - Configure `CorsConfigurationSource` with explicit allowed origins, methods, and headers—never combine `allowedOrigins("*")` with `allowCredentials(true)`.
- **R5 (`MUST`):** Map `AuthenticationEntryPoint` (`401`) and `AccessDeniedHandler` (`403`) to RFC 9457 `ProblemDetail` (`application/problem+json`) with stable `UPPER_SNAKE_CASE` error codes (`AUTH_UNAUTHORIZED`, `AUTH_FORBIDDEN`) and `traceId` without disclosing internal authorization logic (adapting [STD-API-002](../../core/api/STD-API-002-api-error-contract-and-compatibility.md) R1–R4).
- **R6 (`MUST`):** Emit structured, tamper-evident audit records (actor, action, resourceType, resourceId, outcome, `traceId`, UTC timestamp) for authentication/authorization failures, privilege changes, and `Restricted` PII operations via a dedicated audit publisher/sink separated from debug logs (adapting [STD-SEC-003](../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md) R6, R7).
- **R7 (`MUST`):** Include automated Spring Security tests (`@WebMvcTest` / integration tests with `spring-security-test`) verifying unauthenticated (`401`), unauthorized role (`403`), and cross-tenant/non-owner IDOR (`403`/`404`) paths on every protected endpoint (adapting [STD-TEST-001](../../core/testing/STD-TEST-001-test-strategy-and-pyramid.md) R4).

## 4. Examples

### Good

```java
@Configuration
@EnableMethodSecurity
public class SecurityConfig {
  @Bean
  SecurityFilterChain apiSecurityFilterChain(
      HttpSecurity http,
      AuthenticationEntryPoint problemEntryPoint,
      AccessDeniedHandler problemAccessDeniedHandler) throws Exception {
    return http
        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .csrf(AbstractHttpConfigurer::disable) // Stateless Bearer JWT API only (R4)
        .authorizeHttpRequests(auth -> auth
            .requestMatchers("/actuator/health/live").permitAll()
            .anyRequest().authenticated()) // Default-deny (R1)
        .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()))
        .exceptionHandling(ex -> ex
            .authenticationEntryPoint(problemEntryPoint)
            .accessDeniedHandler(problemAccessDeniedHandler))
        .build();
  }
}
```

### Bad

```java
// Violates R1 (permitAll default), R4 (wildcard CORS with credentials), R5 (default HTML/leaky errors)
http.authorizeHttpRequests(a -> a.anyRequest().permitAll())
    .cors(c -> c.configurationSource(req -> {
      CorsConfiguration cfg = new CorsConfiguration();
      cfg.setAllowedOrigins(List.of("*"));
      cfg.setAllowCredentials(true);
      return cfg;
    }));
```

## 5. Verification & Enforcement

- **Automated / CI:** `@WebMvcTest` and integration tests asserting `401`/`403`/IDOR rejection and RFC 9457 payloads; ArchUnit or static rules flagging `.anyRequest().permitAll()` and wildcard CORS + credentials; audit-event assertions in integration tests for sensitive endpoints.
- **Code Review / AI Check:** Inspect `SecurityFilterChain`, `JwtDecoder` validators (`iss`/`aud`/`alg`), `@PreAuthorize` ownership guards, CSRF/CORS config, and audit emission on sensitive operations.
- **Acceptance Criteria:**
  - **PASS:** `SecurityFilterChain` enforces `.anyRequest().authenticated()` (R1); JWT validation enforces `alg`, `iss`, `aud`, `exp`, `nbf` (R2); protected operations enforce method/ownership AuthZ (R3); CSRF/CORS comply with session mode (R4); `401`/`403` return RFC 9457 `ProblemDetail` (R5); sensitive actions emit structured audit events to a segregated audit sink (R6); negative security tests pass in CI (R7).
  - **FAIL:** Any `.anyRequest().permitAll()`, unvalidated JWT audience/issuer/algorithm, CSRF disabled on cookie-authenticated endpoints, wildcard CORS with credentials, or protected endpoint lacking `401`/`403`/IDOR tests.

## 6. References

- Extends: [STD-SEC-001](../../core/security/STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-002](../../core/security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-SEC-003](../../core/security/STD-SEC-003-data-privacy-pii-and-audit-logging.md), [STD-API-002](../../core/api/STD-API-002-api-error-contract-and-compatibility.md), [STD-TEST-001](../../core/testing/STD-TEST-001-test-strategy-and-pyramid.md)
- Version Policy: [VERSION-POLICY.md](../VERSION-POLICY.md)
- Related Stack Standards: [STD-JAVA-001](STD-JAVA-001-spring-boot-architecture-and-conventions.md), [STD-JAVA-002](STD-JAVA-002-spring-data-jpa-and-testing.md)
- Official Sources: [Spring Security Reference Documentation](https://docs.spring.io/spring-security/reference/index.html), [Spring Security OAuth2 Resource Server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html)
