---
id: STD-SEC-003
title: Data Privacy, PII Classification & Audit Logging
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
  - privacy
  - pii
  - audit-logging
  - compliance
owner: security-guild
last_reviewed: 2026-12-22
---

# STD-SEC-003: Data Privacy, PII Classification & Audit Logging

## 1. Purpose & Context

Improper handling of Personally Identifiable Information (PII), unbounded data retention, and missing audit trails expose users to harm and organizations to regulatory and forensic failures. Clear data classification, minimization, redaction, and tamper-evident audit logging establish enforceable privacy and accountability boundaries.

## 2. Scope

- **Applies to:** All services, datastores, APIs, analytical exports, client applications, and logging/telemetry pipelines that collect, process, store, transmit, or expose user or regulated data.
- **Out of scope:** Application secrets/credentials management ([STD-SEC-001](STD-SEC-001-secrets-and-configuration-security.md)), cryptographic algorithm selection and OWASP/AuthZ mechanics ([STD-SEC-002](STD-SEC-002-input-validation-authn-authz-and-owasp.md)), and technical application error telemetry ([STD-ARCH-002](../architecture/STD-ARCH-002-reliability-and-observability.md)).

## 3. Rules

- **R1 (`MUST`):** Classify every persisted dataset, schema entity, and API payload using four standard tiers documented in technical specifications and data dictionaries:
  - `Public` — Approved for unrestricted external disclosure.
  - `Internal` — Operational data restricted to authorized workforce/systems.
  - `Confidential` — Business-sensitive or customer-private records (e.g., orders, contracts, pricing).
  - `Restricted` — PII, authentication artifacts, financial/payment identifiers, health/government IDs, or legally regulated personal data.
- **R2 (`MUST`):** Apply **data minimization**: collect, persist, and return in API responses only the minimum `Confidential` and `Restricted` (PII) fields required for the documented business purpose. Never copy production PII into non-production or test environments ([STD-TEST-002](../testing/STD-TEST-002-test-determinism-and-data-isolation.md) R5).
- **R3 (`MUST`):** Protect `Confidential` and `Restricted` data both **in transit** (TLS 1.2+ per [STD-SEC-002](STD-SEC-002-input-validation-authn-authz-and-owasp.md) R4) and **at rest** (disk/volume encryption at minimum, plus application/column-level encryption or tokenization for high-risk PII such as national IDs or payment tokens, using managed keys).
- **R4 (`MUST`):** Mask or redact all `Restricted` (PII) fields before writing to application logs, internal error traces ([STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md) R4), metrics labels, analytics events, or non-privileged UI views (e.g., `j***@example.com`, `****-1234`, or tokenized subject IDs).
- **R5 (`MUST`):** Define an explicit **retention period** and automated **deletion or irreversible anonymization** workflow for every `Confidential` and `Restricted` dataset—including backups/exports policy and user-deletion/erasure requests where legally applicable.
- **R6 (`MUST`):** Record structured, immutable **audit log entries** for all security-sensitive and business-critical operations (authentication changes, role/permission grants or revocations, privileged data exports, `Restricted` PII reads/updates/deletions, financial state transitions, and configuration/policy changes). Every audit record MUST include:
  - `timestamp` (UTC ISO-8601)
  - `actorId` and `actorType` (user, service, system)
  - `action` (standardized verb/event name)
  - `resourceType` and `resourceId`
  - `outcome` (`SUCCESS` or `DENIED`/`FAILURE`)
  - `traceId` / correlation ID and source context (e.g., client IP/service origin)
- **R7 (`MUST`):** Store audit logs separately from general operational debug logs with **append-only / tamper-evident controls**, least-privilege read access (segregated from application developers/administrators who perform the audited actions), and documented audit retention aligned with compliance requirements.
- **R8 (`SHOULD`):** Prefer opaque internal surrogate identifiers (`userId`, `subjectId`) over raw PII (email, phone number, government ID) in URLs, query strings, cache keys, and cross-service messages.

## 4. Examples

### Good

```json
{
  "timestamp": "2026-12-22T06:10:00Z",
  "actorId": "usr_admin_42",
  "actorType": "user",
  "action": "CUSTOMER_PII_EXPORTED",
  "resourceType": "customer_profile",
  "resourceId": "cust_9012",
  "outcome": "SUCCESS",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "reason": "TICKET-8841"
}
```

### Bad

```text
// Violates R4, R6, R8: raw PII in URL and unstructured operational log, zero tamper-evident audit event
GET /api/v1/customers?nationalId=012345678901
log.info("Exported profile for jane.doe@example.com SSN=123-45-6789")
```

## 5. Verification & Enforcement

- **Automated / CI:** Automated PII/redaction unit tests verifying log outputs scrub `Restricted` fields; schema/tech-spec review gate verifying classification and retention metadata; automated audit-event assertions in integration tests for sensitive endpoints.
- **Code Review / AI Check:** Inspect new schemas, APIs, logs, URLs, and admin actions for data classification, minimization, encryption at rest, PII masking, retention policy, and structured audit trail emission.
- **Acceptance Criteria:**
  - **PASS:** Every new dataset/payload has documented classification (R1) and retention/deletion policy (R5); only necessary PII is collected/returned (R2); `Confidential`/`Restricted` data is encrypted in transit and at rest (R3); logs/metrics/traces redact PII (R4); sensitive operations emit complete structured audit events to an append-only, access-controlled audit store (R6, R7).
  - **FAIL:** Unclassified PII table/endpoint, raw PII in URLs or operational logs, missing encryption at rest for `Restricted` data, unbounded PII retention with no deletion path, or sensitive admin/permission change without an audit trail record.

## 6. References

- Related Standards: [STD-SEC-001](STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-002](STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-CODE-002](../coding/STD-CODE-002-error-handling-and-defensive-boundaries.md), [STD-ARCH-002](../architecture/STD-ARCH-002-reliability-and-observability.md), [STD-TEST-002](../testing/STD-TEST-002-test-determinism-and-data-isolation.md)
- Templates: [templates/tech-spec-template.md](../../../templates/tech-spec-template.md)
- External: [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
