---
id: STD-SEC-002
title: Input Validation, AuthN/AuthZ, OWASP, and AI Security Controls
domain: security
layer: core
stacks:
  - all
status: active
version: 1.0.0
severity: must
extends: []
applies_to:
  - security
  - owasp
  - authn
  - authz
  - input-validation
owner: security-guild
last_reviewed: 2026-12-22
---

# STD-SEC-002: Input Validation, AuthN/AuthZ, OWASP, and AI Security Controls

## 1. Purpose & Context

Core application vulnerabilities—broken access control, injection, insecure deserialization, and vulnerable dependencies—are preventable when secure defaults are enforced consistently across human-written and AI-assisted code.

## 2. Scope

- **Applies to:** All backend APIs, web frontends, database access layers, game/client-server boundaries, and third-party dependency usage.
- **Out of scope:** Network-perimeter infrastructure and cloud IAM policies (governed by platform security).

## 3. Rules

- **R1 (`MUST`):** Enforce **default-deny authorization** on the server for every protected endpoint and resource, verifying both functional permission (RBAC/ABAC) and object-level ownership (preventing IDOR/BOLA). Never trust client-supplied roles, prices, or user IDs.
- **R2 (`MUST`):** Validate and constrain all untrusted inputs on the server (type, length, range, format, allowlist) before processing; treat UI/client validation strictly as UX enhancement, never a security boundary.
- **R3 (`MUST`):** Prevent injection attacks using parameterized queries/prepared statements for SQL, safe APIs for OS commands (avoid shell interpolation), and context-aware output encoding to prevent XSS.
- **R4 (`MUST`):** Use modern, standard cryptographic libraries and algorithms (TLS 1.2+ in transit, strong password hashing such as Argon2id/bcrypt, vetted AEAD encryption). Never roll custom cryptography or use broken hashes (MD5/SHA-1) for passwords or integrity.
- **R5 (`MUST`):** Pin and continuously scan third-party dependencies (SCA/Dependabot/Snyk) and remediate Critical/High vulnerabilities within SLA. Do not install unverified or AI-hallucinated packages without checking provenance.
- **R6 (`MUST`):** Apply security review to all AI-generated code touching authentication, authorization, SQL/dynamic queries, file paths, deserialization, or external URLs (SSRF).
- **R7 (`SHOULD`):** Enforce secure HTTP headers (CSP, HSTS, `X-Content-Type-Options: nosniff`, strict CORS allowlists) and rate limiting on authentication and public write endpoints.

## 4. Examples

### Good

```sql
-- Parameterized query prevents SQL injection (R3)
SELECT id, status FROM customer_orders WHERE id = :orderId AND customer_id = :authenticatedCustomerId;
```

### Bad

```text
-- String concatenation + missing ownership check (violates R1, R3)
query = "SELECT * FROM customer_orders WHERE id = " + req.params.orderId
```

## 5. Verification & Enforcement

- **Automated / CI:** SAST (CodeQL / SonarQube), SCA dependency vulnerability scanning (GitHub Dependabot / Trivy), and authorization negative tests in CI.
- **Code Review / AI Check:** Verify every new endpoint has explicit AuthN/AuthZ annotations/middleware, object-level ownership checks, input validation, parameterized queries, and legitimate dependency provenance.

## 6. References

- Related Standards: `STD-SEC-001`, `STD-API-002`, `STD-DB-001`, `STD-CODE-002`
- External: [OWASP Top 10](https://owasp.org/www-project-top-ten/)
