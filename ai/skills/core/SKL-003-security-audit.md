---
id: SKL-003
name: security-audit
description: Performs a targeted application security review checking secrets hygiene, AuthN/AuthZ, OWASP Top 10 controls, and dependency provenance.
layer: core
stacks:
  - all
status: active
version: 1.0.0
standards_referenced:
  - STD-SEC-001
  - STD-SEC-002
  - STD-CODE-002
  - STD-API-002
inputs:
  - Source files, configuration files, dependency manifests, or PR diff
  - Intended trust boundary and authentication/authorization model
outputs:
  - Prioritized security findings with OWASP category, Standard ID citation, exploit scenario, and remediation
triggers:
  - security audit
  - check security vulnerabilities
  - review auth and secrets
owner: security-guild
---

# SKL-003: Application Security Audit

## 1. Objective

Identify security flaws in application code, configs, and dependencies against `STD-SEC-001` and `STD-SEC-002`, with extra focus on high-risk areas in AI-assisted code.

## 2. Procedure

1. **Secrets & Config Audit (`STD-SEC-001`):** Scan source, config files, Dockerfiles, tests, and client/frontend bundles (`environment*.ts`) for hardcoded credentials, API keys, private keys, JWT secrets, or unredacted sensitive logs.
2. **Access Control & Ownership (`STD-SEC-002 R1`):** Inspect every endpoint/handler for explicit server-side authentication and authorization (default-deny). Verify object-level ownership checks (IDOR/BOLA prevention) and ensure roles/prices/user IDs are never trusted from client payloads.
3. **Injection & Input Validation (`STD-SEC-002 R2, R3`):** Check all SQL/JPQL/native queries for parameterization, OS/shell commands for command injection, file paths for path traversal, outbound URLs for SSRF, and frontend templates/DOM sinks for XSS (`bypassSecurityTrust*`, `innerHTML`).
4. **Cryptography & Error Leakage (`STD-SEC-002 R4`, `STD-CODE-002 R4`):** Flag weak hashes (MD5/SHA-1 for passwords/signatures), hardcoded IVs/salts, insecure TLS bypasses, and leaked stack traces or internal SQL messages.
5. **Dependency & Supply Chain (`STD-SEC-002 R5`):** Check added/updated packages in `pom.xml`, `build.gradle`, `package.json`, etc., for version pinning, typosquatting, or unnecessary high-privilege dependencies.

## 3. Output Format

Group findings by risk (`Critical`, `High`, `Medium`, `Low`). For each finding state:
- **Location:** `file:line`
- **Standard:** `STD-SEC-001` / `STD-SEC-002 (Rn)`
- **Risk / Exploit Path:** 1–2 sentences
- **Remediation:** Exact code or configuration fix
