---
id: STD-SEC-001
title: Secrets Management and Configuration Security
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
  - secrets
  - configuration
  - ai-safety
owner: security-guild
last_reviewed: 2026-12-22
---

# STD-SEC-001: Secrets Management and Configuration Security

## 1. Purpose & Context

Leaked credentials, API keys, and private certificates remain one of the fastest paths to full system compromise—especially when secrets enter Git history, logs, client bundles, or AI prompts. Strict separation of secrets from code and configuration protects all environments.

## 2. Scope

- **Applies to:** All source repositories, CI/CD pipelines, runtime configurations, frontend/client builds (Angular, Unity), database credentials, and AI assistant sessions.
- **Out of scope:** Public non-sensitive client identifiers explicitly designed to be public (e.g., OAuth public client IDs with PKCE).

## 3. Rules

- **R1 (`MUST NOT`):** Hardcode secrets (passwords, API tokens, private keys, signing secrets, DB connection strings with credentials) in source code, config files, Dockerfiles, client builds, or Git commits.
- **R2 (`MUST`):** Inject secrets at runtime from an approved secrets manager or encrypted CI/CD secret store (e.g., Vault, AWS/GCP/Azure Secret Manager, GitHub Actions Secrets).
- **R3 (`MUST NOT`):** Embed privileged secrets in frontend bundles (Angular) or game/client binaries (Unity)—treat all client-side code and assets as publicly extractable.
- **R4 (`MUST NOT`):** Log, serialize into error payloads, or paste real production secrets/credentials/PII into AI prompts, issue trackers, or chat channels.
- **R5 (`MUST`):** Apply least privilege to every service account, API key, and database credential; use distinct credentials per environment (dev/staging/prod).
- **R6 (`MUST`):** Rotate compromised or leaked credentials immediately and revoke old keys; removing a secret from a later Git commit does NOT neutralize a leak.
- **R7 (`SHOULD`):** Commit a `.env.example` (or documented config schema) containing placeholder keys only, so developers and AI tools know required variables without real values.

## 4. Examples

### Good

```yaml
# application.yml (references runtime environment variable only)
datasource:
  url: ${DB_URL}
  username: ${DB_USERNAME}
  password: ${DB_PASSWORD}
```

### Bad

```yaml
# application.yml (hardcoded production password — violates R1)
datasource:
  password: "ProdSecretPassword!2026"
```

## 5. Verification & Enforcement

- **Automated / CI:** Enable GitHub Secret Scanning + Push Protection and pre-commit secret detectors (e.g., Gitleaks/TruffleHog).
- **Code Review / AI Check:** Reject any PR introducing literal tokens, keys, `.env` files with real values, or privileged credentials inside client/frontend projects.

## 6. References

- Related Standards: `STD-SEC-002`, `STD-SE-001`, `STD-ARCH-002`
- External: [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
