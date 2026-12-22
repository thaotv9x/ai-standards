---
id: STD-SEC-002
title: Input Validation, AuthN/AuthZ, OWASP, and AI Security Controls
domain: security
layer: core
stacks:
  - all
status: active
version: 1.1.0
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

Core application vulnerabilities—broken access control, injection, insecure authentication/session handling, SSRF, and vulnerable third-party packages—are preventable when objective, verifiable security defaults are enforced consistently across human-written and AI-assisted code.

## 2. Scope

- **Applies to:** All backend APIs, web frontends, database access layers, client-to-server trust boundaries, and third-party dependency usage.
- **Out of scope:** Secrets storage/injection ([STD-SEC-001](STD-SEC-001-secrets-and-configuration-security.md)), data privacy/PII classification & audit trails ([STD-SEC-003](STD-SEC-003-data-privacy-pii-and-audit-logging.md)), network-perimeter infrastructure, and cloud IAM policies (governed by platform security).

## 3. Rules

- **R1 (`MUST`):** Enforce **default-deny authorization** on the server for every protected endpoint and resource, verifying both functional permission (RBAC/ABAC) and object-level ownership (preventing IDOR/BOLA). Never trust client-supplied roles, prices, or user identifiers.
- **R2 (`MUST`):** Validate and constrain all untrusted inputs on the server (type, length, range, format, allowlist) before processing; treat client/UI validation strictly as UX guidance, never a security boundary.
- **R3 (`MUST`):** Prevent injection attacks using parameterized queries/prepared statements for SQL, safe non-shell APIs for OS commands, and context-aware output encoding to prevent XSS.
- **R4 (`MUST`):** Use vetted, modern cryptographic libraries and authentication/session controls:
  - **Transport & hashing:** Enforce TLS 1.2+ in transit, strong memory-hard password hashing (Argon2id/bcrypt), and vetted AEAD encryption; never roll custom cryptography or use broken hashes (MD5/SHA-1) for passwords or integrity.
  - **JWT validation:** Explicitly allowlist accepted signing algorithms (forbid `alg: none` and asymmetric/symmetric key confusion), verify cryptographic signature against trusted keys, and validate `iss`, `aud`, `exp`, and `nbf` claims on every request.
  - **Session cookies:** Issue authentication session cookies with `HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict`), minimal `Path`/`Domain`, bounded idle and absolute timeouts, and regenerate session IDs upon login or privilege change.
- **R5 (`MUST`):** Prevent **SSRF (Server-Side Request Forgery)** on any server-side outbound request influenced by user or external input: enforce strict scheme (`https`) and destination host allowlists, block loopback/private/link-local/cloud-metadata IP ranges (e.g., `127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`, `::1`), and re-validate resolved IPs across redirects.
- **R6 (`MUST`):** Pin and continuously scan third-party dependencies (SCA), verify package provenance before installing (never install unverified or AI-hallucinated packages), and enforce default vulnerability SLAs (individual projects MAY adopt stricter SLAs):
  - **Critical** (CVSS >= 9.0, active exploitation, unauthenticated RCE, or auth bypass): mitigate/contain within **24 hours**, remediate within **72 hours** (justified by imminent full-compromise exposure).
  - **High** (CVSS 7.0–8.9, privilege escalation, or significant data exposure): remediate within **14 calendar days** (justified by high exploitability within standard sprint cadence).
  - **Emergency exception process:** If a patch is unavailable or causes severe regression, a time-bound waiver MUST document compensating controls, an explicit expiration date (<= 30 days), and written approval from both Security Guild and Engineering Lead.
- **R7 (`MUST`):** Require explicit security review on all AI-generated or AI-assisted code touching authentication, authorization, dynamic/SQL queries, file paths, deserialization, cryptography, or outbound URLs.
- **R8 (`SHOULD`):** Enforce secure HTTP response headers (CSP, HSTS, `X-Content-Type-Options: nosniff`, strict CORS allowlists) and rate limiting on authentication and public write endpoints.

## 4. Examples

### Good

```sql
-- Parameterized query enforcing object-level ownership (R1, R3)
SELECT id, status
FROM customer_orders
WHERE id = :orderId
  AND customer_id = :authenticatedCustomerId;
```

### Bad

```text
-- String concatenation + missing ownership check (violates R1, R3)
query = "SELECT * FROM customer_orders WHERE id = " + request.params.orderId
```

## 5. Verification & Enforcement

- **Automated / CI:** SAST (e.g., CodeQL/SonarQube), SCA dependency vulnerability scanning with Critical/High SLA gates, and automated negative authorization tests (`401`/`403`/IDOR) in CI.
- **Code Review / AI Check:** Verify default-deny AuthZ & object ownership, server-side input bounds, parameterized queries, JWT `alg`/claim checks, cookie flags, SSRF allowlists, and verified dependency provenance.
- **Acceptance Criteria:**
  - **PASS:** Every protected endpoint enforces server-side AuthZ + ownership (R1); inputs validated server-side (R2); zero injection sinks (R3); crypto/JWT/cookie controls comply (R4); external URL fetchers enforce SSRF IP/host checks (R5); zero overdue Critical/High CVEs without an approved time-bound waiver (R6); AI-assisted security-sensitive diffs reviewed by a human (R7).
  - **FAIL:** Any missing server-side AuthZ/IDOR check, unparameterized SQL, `alg: none`/unverified JWT claim, insecure session cookie, unvalidated SSRF target, or overdue Critical/High CVE without waiver.

## 6. References

- Related Standards: [STD-SEC-001](STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-003](STD-SEC-003-data-privacy-pii-and-audit-logging.md), [STD-SE-003](../software-engineering/STD-SE-003-ci-cd-and-build-reproducibility.md), [STD-API-002](../api/STD-API-002-api-error-contract-and-compatibility.md), [STD-DB-001](../database/STD-DB-001-schema-design-and-naming.md), [STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md)
- External: [OWASP Top 10](https://owasp.org/www-project-top-ten/), [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
