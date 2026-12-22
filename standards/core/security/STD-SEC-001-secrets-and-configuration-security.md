---
id: STD-SEC-001
title: Secrets Management and Configuration Security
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
  - secrets
  - configuration
  - ai-safety
owner: security-guild
last_reviewed: 2026-12-22
---

# STD-SEC-001: Secrets Management and Configuration Security

## 1. Purpose & Context

Leaked credentials, API keys, and private certificates are among the fastest paths to full system compromise—especially when secrets enter Git history, logs, client bundles, or AI prompts. Strict separation of secrets from code and configuration protects every environment.

## 2. Scope

- **Applies to:** All source repositories, CI/CD pipelines, runtime configurations, browser/frontend bundles, distributed client binaries, database credentials, and AI assistant sessions.
- **Out of scope:** Public non-sensitive client identifiers explicitly designed to be public (e.g., OAuth public client IDs used with PKCE) and PII data classification/retention/audit policies (covered in [STD-SEC-003](STD-SEC-003-data-privacy-pii-and-audit-logging.md)).

## 3. Rules

- **R1 (`MUST NOT`):** Hardcode secrets (passwords, API tokens, private keys, signing secrets, database connection strings with embedded credentials) in source code, configuration files, container images, client builds, or Git commits.
- **R2 (`MUST`):** Inject secrets at runtime from an approved secrets manager or encrypted CI/CD secret store (e.g., Vault, cloud secret managers, encrypted pipeline secrets).
- **R3 (`MUST NOT`):** Embed privileged secrets in browser/frontend bundles, mobile packages, or distributed client binaries—treat all client-side code and assets as publicly extractable.
- **R4 (`MUST NOT`):** Log, serialize into external error responses, or paste real production secrets, credentials, or unredacted PII into AI prompts, issue trackers, or chat channels.
- **R5 (`MUST`):** Apply least privilege to every service account, API token, and database credential; use strictly distinct credentials per environment (dev, staging, prod).
- **R6 (`MUST`):** Rotate compromised or leaked credentials immediately and revoke old keys; deleting a secret in a subsequent Git commit does NOT neutralize exposure.
- **R7 (`SHOULD`):** Prefer short-lived, auto-rotated credentials (e.g., OIDC workload identity, ephemeral tokens) over long-lived static secrets, and enforce scheduled rotation policies for any remaining static keys.
- **R8 (`SHOULD`):** Commit a documented `.env.example` or configuration template with placeholder keys only so engineers and AI assistants know required variable names without exposing real values.

## 4. Examples

### Good

```yaml
# Runtime configuration referencing injected environment variables only (R1, R2)
database:
  url: ${DB_URL}
  username: ${DB_USERNAME}
  password: ${DB_PASSWORD}
```

### Bad

```yaml
# Hardcoded production credential committed to config (violates R1)
database:
  password: "ProdSecretPassword!2026"
```

## 5. Verification & Enforcement

- **Automated / CI:** Enable repository secret scanning, push protection, and pre-commit/CI secret detectors (e.g., Gitleaks or equivalent).
- **Code Review / AI Check:** Reject any PR introducing literal keys/tokens, real `.env` files, privileged credentials inside client bundles, or unredacted secret logging.
- **Acceptance Criteria:**
  - **PASS:** Automated secret scan reports zero findings (R1); runtime secrets resolve from approved secret stores/environment bindings (R2); zero privileged secrets appear in client/frontend artifacts (R3); zero secrets logged or shared in prompts/tickets (R4); distinct least-privilege credentials configured per environment (R5).
  - **FAIL:** Any hardcoded secret or private key in code/config/history, secret embedded in client build, shared prod/dev credential, or unrotated leaked key.

## 6. References

- Related Standards: [STD-SEC-002](STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-SEC-003](STD-SEC-003-data-privacy-pii-and-audit-logging.md), [STD-SE-001](../software-engineering/STD-SE-001-git-branching-and-commits.md), [STD-ARCH-002](../architecture/STD-ARCH-002-reliability-and-observability.md), [STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md)
- External: [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
