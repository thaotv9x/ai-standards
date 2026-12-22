---
id: STD-SE-003
title: CI/CD & Build Reproducibility
domain: software-engineering
layer: core
stacks:
  - all
status: active
version: 1.0.0
severity: must
extends: []
applies_to:
  - ci-cd
  - build
  - reproducibility
  - supply-chain
  - release
owner: standards-maintainers
last_reviewed: 2026-12-22
---

# STD-SE-003: CI/CD & Build Reproducibility

## 1. Purpose & Context

Non-reproducible builds, floating dependencies, manual deployment steps, and mutable artifacts cause "works on my machine" failures, supply-chain compromises, and slow incident rollbacks. Platform-agnostic CI/CD and build reproducibility rules ensure every released artifact is deterministic, traceable, verified, and safely recoverable.

## 2. Scope

- **Applies to:** All automated build, test, packaging, artifact publishing, and deployment pipelines across any CI/CD platform (e.g., GitHub Actions, GitLab CI, Jenkins, Azure Pipelines).
- **Out of scope:** Git branching and commit conventions ([STD-SE-001](STD-SE-001-git-branching-and-commits.md)), human code review workflows ([STD-SE-002](STD-SE-002-code-review-and-pull-requests.md)), and secret store mechanics ([STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md)).

## 3. Rules

- **R1 (`MUST`):** Define all CI/CD pipelines declaratively as **pipeline-as-code** in version control alongside the repository and execute builds on clean, ephemeral runners with pinned toolchain/runtime versions (never rely on undocumented, stateful build hosts).
- **R2 (`MUST`):** Commit deterministic dependency **lockfiles** (or exact version-pinned manifests) to version control and enforce frozen/locked dependency installation in CI (fail if the lockfile is out of sync with the manifest). Never resolve floating major/latest tags (`latest`, `*`) for production dependencies or container base images.
- **R3 (`MUST`):** Enforce **build once, promote many**: compile and package an immutable, uniquely versioned artifact (tagged with semantic version and/or full Git commit SHA + cryptographic digest) once from source, and promote that exact artifact across environments (dev -> staging -> prod) injecting environment configuration solely at runtime.
- **R4 (`MUST`):** Preserve **build provenance and artifact integrity**: record commit SHA, build ID, source ref, and cryptographic checksums (SHA-256) with every published release artifact; verify artifact digests before deployment.
- **R5 (`MUST`):** Gate merges and releases on automated **quality gates** executed identically in CI (reproducible build, linting/formatting, unit/integration/contract tests per [STD-TEST-001](../testing/STD-TEST-001-test-strategy-and-pyramid.md), secret scanning per [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md), and SAST/SCA per [STD-SEC-002](../security/STD-SEC-002-input-validation-authn-authz-and-owasp.md)).
- **R6 (`MUST`):** Harden CI/CD **software supply-chain security**:
  - Grant pipeline jobs minimum required permissions (default read-only repository/token scope).
  - Pin third-party CI steps, plugins, and container base images to immutable digests/SHAs (or vetted version tags verified by hash) rather than mutable branch names.
  - Isolate untrusted PR build contexts from production deployment credentials.
- **R7 (`MUST`):** Maintain end-to-end **release and deployment traceability** linking each deployed artifact to its exact Git commit SHA, release tag/version, changelog entry, and pipeline run record, and maintain a documented, tested **rollback or forward-fix recovery procedure** (re-deploying the prior immutable artifact digest).
- **R8 (`SHOULD`):** Generate a machine-readable Software Bill of Materials (**SBOM**, e.g., CycloneDX or SPDX) and signed build provenance attestation (e.g., SLSA) for production release artifacts.

## 4. Examples

### Good

```text
Pipeline-as-code on ephemeral runner (pinned runtime v22.x / pinned base digest sha256:...):
1. Checkout exact commit SHA -> verify locked dependencies (frozen lockfile install)
2. Run build + lint + unit/integration tests + secret/SAST/SCA gates
3. Produce immutable artifact `order-service:1.4.0-sha.a1b2c3d` + SHA-256 digest + SBOM
4. Promote exact digest to staging -> verify smoke check -> promote exact digest to production
5. Rollback path: re-point deployment to previous immutable digest `order-service:1.3.2-sha.9f8e7d6`
```

### Bad

```text
# Violates R2, R3, R6: floating :latest base image, rebuilding separately per environment, wide write tokens
FROM runtime:latest
run install-latest-packages
rebuild-on-prod-server-with-prod-secrets
```

## 5. Verification & Enforcement

- **Automated / CI:** CI pipeline verifies frozen lockfile integrity, immutable image/action pinning, minimal token permissions, passing quality gates, and artifact SHA-256/metadata emission on release tags.
- **Code Review / AI Check:** Inspect pipeline definitions, Dockerfiles/build scripts, and dependency manifests for floating versions (`latest`, unpinned actions), environment-specific rebuilds, excessive pipeline permissions, or missing rollback documentation.
- **Acceptance Criteria:**
  - **PASS:** Pipeline is version-controlled on ephemeral runners with pinned runtimes (R1); lockfiles are committed and enforced frozen in CI with zero `:latest` prod images (R2); identical immutable artifacts are promoted across environments with SHA/digest provenance (R3, R4); automated quality gates block non-compliant builds (R5); CI permissions are least-privilege and third-party steps pinned (R6); deployment traceability and rollback-by-digest are documented (R7).
  - **FAIL:** Manual/undocumented production builds, unpinned `:latest` prod base images or unlocked CI installs, rebuilding separate artifacts per environment, overly broad CI tokens exposed to untrusted PRs, or missing rollback procedure.

## 6. References

- Related Standards: [STD-SE-001](STD-SE-001-git-branching-and-commits.md), [STD-SE-002](STD-SE-002-code-review-and-pull-requests.md), [STD-SEC-001](../security/STD-SEC-001-secrets-and-configuration-security.md), [STD-SEC-002](../security/STD-SEC-002-input-validation-authn-authz-and-owasp.md), [STD-TEST-001](../testing/STD-TEST-001-test-strategy-and-pyramid.md)
- Workflows: [workflows/release-readiness.md](../../../workflows/release-readiness.md)
- External: [SLSA Supply-Chain Levels for Software Artifacts](https://slsa.dev/)
