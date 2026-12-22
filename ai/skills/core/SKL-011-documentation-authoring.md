---
id: SKL-011
name: documentation-authoring
description: Author and synchronize engineering documentation (READMEs, ADRs, runbooks, API guides, PR descriptions, and changelogs) strictly from verified source code and command outputs without fabricating facts.
layer: core
stacks:
  - all
status: active
version: 1.0.0
standards_referenced:
  - STD-SE-001
  - STD-SE-002
  - STD-SE-003
  - STD-ARCH-001
  - STD-API-001
  - STD-SEC-001
  - STD-SEC-003
inputs:
  - Verified source files, git diff, schemas, or execution outputs to document
  - Target document template (`templates/adr-template.md`, `templates/pr-template.md`, `templates/tech-spec-template.md`, or repo README/runbook)
  - Applicable standards and `governance/authoring-guide.md` conventions
outputs:
  - Accurate, link-verified, standards-compliant Markdown documentation aligned with actual repository state
triggers:
  - update documentation
  - write adr
  - update readme
  - draft release notes
  - write runbook
owner: standards-maintainers
---

# SKL-011: Documentation Authoring & Synchronization

## 1. Objective

Provide a shared, reusable capability for authoring and maintaining accurate engineering documentation (READMEs, ADRs, operational runbooks, API usage docs, PR descriptions, and changelogs) across multiple Agents, eliminating the need for a separate standalone documentation agent while preventing documentation drift and fabricated claims.

## 2. Applicability & Prerequisites

- **Primary Agents:** `AGT-002` (`solution-architect` — ADRs, architecture docs, specs), `AGT-001` (`ai-orchestrator` — release summaries, PR/handoff reports), `AGT-003`/`AGT-004`/`AGT-005` (inline module READMEs, API/migration docs within their allowed write scopes).
- **Required Context:**
  - [AI Operating Principles](../../../ai/principles/ai-operating-principles.md) (evidence-over-assertion; never claim unverified runtime behavior).
  - [Authoring Guide](../../../governance/authoring-guide.md) (naming conventions, frontmatter rules, relative links).
  - Relevant template under [templates/](../../../templates/README.md).

## 3. Procedure

1. **Source-of-Truth Verification:** Read the actual code, schema, config, or command output being documented BEFORE writing prose. Never guess flag names, version numbers, file paths, or runtime guarantees.
2. **Template & Convention Alignment:**
   - Use [adr-template.md](../../../templates/adr-template.md) for Architecture Decision Records (never self-approve an ADR; leave status as `proposed` until Human Owner accepts).
   - Use [pr-template.md](../../../templates/pr-template.md) for Pull Request summaries (`STD-SE-002`).
   - Follow file naming conventions in [governance/authoring-guide.md](../../../governance/authoring-guide.md).
3. **Policy vs. Runtime Honesty:** Clearly distinguish declared configuration/policy from verified runtime execution (`ai-operating-principles.md`). If a verification command could not run in the current environment, state that explicitly as unverified/deferred.
4. **Secrets & Privacy Scrubbing:** Verify that examples, curl snippets, configuration samples, and troubleshooting logs contain zero real secrets, credentials, internal-only URLs, or real PII (`STD-SEC-001`, `STD-SEC-003`).
5. **Relative Link & Sync Integrity:**
   - Use relative Markdown links for internal repository references.
   - Confirm every linked file path exists on disk.
   - Avoid trailing whitespace or broken code fences.

## 4. Output Contract

- Updated or newly drafted Markdown file(s) strictly within the invoking Agent's `allowed_write_paths`.
- A concise change summary listing:
  1. Files created/modified
  2. Source artifacts verified against
  3. Link/formatting check confirmation
  4. Any items intentionally left `proposed` or `unverified` pending human review

## 5. Verification & Golden Test Scenarios

- **Positive scenario:** Updating a service README and ADR draft after adding a new paginated endpoint -> matches actual route paths, links resolve cleanly, ADR remains `proposed` for human sign-off, and sample payloads use synthetic placeholder tokens (`<API_TOKEN>`).
- **Negative scenario:** Drafting documentation that claims "all security tests passed in CI" without command output, includes a real bearer token in a curl example, or creates broken relative links -> MUST fail verification (`STD-SEC-001`, `ai-operating-principles.md`).
