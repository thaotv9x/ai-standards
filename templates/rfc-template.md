<!--
  Filename convention (governance/authoring-guide.md):
    governance/rfcs/RFC-XXXX-<kebab-slug>.md (4-digit sequential ID)
  After creating or deciding an RFC:
    1. Update the RFC Index in governance/rfcs/README.md.
    2. Register the RFC under allocated.rfcs in governance/standard-id-registry.yaml.
-->
# RFC-XXXX: Replace With Proposal Title

- **ID:** RFC-XXXX
- **Status:** Proposed | Accepted | Rejected | Superseded
- **Author(s):** Name / GitHub Handle
- **Created:** YYYY-MM-DD
- **Target Review Window:** YYYY-MM-DD to YYYY-MM-DD (minimum 3–5 business days)
- **Impact Level:** MAJOR | Cross-Cutting MINOR
- **Affected Domains / Stacks:** e.g., `core/api`, `stacks/java-spring-boot`

## 1. Summary

A concise 3–5 sentence overview of the proposed standard or governance change.

## 2. Motivation & Problem Statement

What concrete engineering, quality, security, or AI-workflow problem does this solve? Include real examples from projects where possible.

## 3. Detailed Proposal

Specify:
- Exact new or modified rules (and their `MUST` / `SHOULD` / `MAY` levels) with objective Acceptance Criteria.
- Affected Standard IDs, schemas, profiles, templates, or adapters.
- Alignment with the three-tier inheritance model (Core vs. Stack vs. Project Override).

## 4. Alternatives Considered

Briefly summarize at least 1–2 alternative approaches and why they were not chosen.

## 5. Impact & Migration Plan

- **Breaking impact on existing projects:** Describe what fails or changes.
- **Deprecation / Sunset window:** Specify `sunset_date` (and `superseded_by` when replacing) per `governance/versioning-policy.md`.
- **Migration steps:** Concrete steps or tooling for consumer projects to upgrade safely.

## 6. Open Questions

- [ ] Question 1
- [ ] Question 2

## 7. Decision & Sign-off

- **Decision Date:** YYYY-MM-DD
- **Approvers:** *(Guilds / Maintainers)*
- **Follow-up ADR / PRs:** *(Links)*
