# Automation, Validation, Runtime Guards & Evaluation Tools (`tools/`)

Zero-dependency Node.js (18+, CI pinned to `22.14.0`) automation suite supporting repository governance, adapter lifecycle management, cryptographic HITL approval verification, runtime handoff enforcement, tamper-evident audit logging, offline E2E simulation, and deterministic evaluation.

> **Five Enforcement Levels (Never Conflate):**
> 1. **Policy declaration:** Standards, Agents, Workflows, MCP/Model YAML policies.
> 2. **Configuration / reference template:** Adapter outputs (`.claude/agents/`, `.agents/agents/`, `AGENTS.md`) & sandbox/MCP templates.
> 3. **Unit-tested implementation:** Verified offline by the test suites below.
> 4. **Installed and active runtime enforcement:** Consumer orchestrator and opt-in hooks wired in live workflows.
> 5. **Verified host OS / container isolation:** Requires building and running the sandbox container on a container-capable host (remains `NOT VERIFIED` locally where Docker daemon is not running).

## Tool Inventory

| Script | Category | Purpose |
|---|---|---|
| [tools/validate/validate-repo.mjs](validate/validate-repo.mjs) | Validation | Validates all 10 JSON Schemas, 31 Standards, 8 Agents, 11 Skills, 7 Workflows, 8 Profiles, MCP/Model policies, sandbox & MCP templates, registry parity, and all Markdown links |
| [tools/validate/test-phase4-contracts.mjs](validate/test-phase4-contracts.mjs) | Contract Tests | Draft 2020-12 positive/negative schema tests, handoff envelope fixtures, golden/PI corpus integrity, and adapter projection assertions |
| [tools/validate/test-adapter-sync.mjs](validate/test-adapter-sync.mjs) | Adapter Regression | Deterministic profile-switch tests (Scenarios A–I): stale managed file cleanup, user-file preservation, modified-file conflict detection, `--check` drift, path traversal defense |
| [tools/validate/test-runtime-guards.mjs](validate/test-runtime-guards.mjs) | Runtime Guard Tests | Tests workflow transition & cycle guards, write-path & special-agent boundaries, signed HITL approvals, secret/PII redaction, and 10 hash-chain audit tamper tests |
| [tools/validate/test-security-remediation.mjs](validate/test-security-remediation.mjs) | Security Regression | 20 Ed25519 HITL authenticity & concurrent/crash replay tests, audit logger redaction/anchoring/dead-PID lock recovery tests, `claude-write-scope-hook.mjs` tests, and `stage-clean-workspace.mjs` tests |
| [tools/sync/sync-standards.mjs](sync/sync-standards.mjs) | Distribution CLI | Profile sync & `--check` drift CLI with explicit `SYNC_MANIFEST.json` ownership tracking, safe obsolete managed-file pruning, and conflict preservation |
| [tools/runtime/approval-store.mjs](runtime/approval-store.mjs) | HITL Crypto & Ledger | Real Ed25519 signature verification (`node:crypto`), strict 6-field context binding, persistent revocation state, and OS-kernel atomic (`wx`) cross-process replay prevention |
| [tools/runtime/verify-handoff.mjs](runtime/verify-handoff.mjs) | Runtime Guard | Zero-dependency envelope, workflow transition/cycle, fail-closed changed-path, and signed HITL approval verifier *(post-handoff verification; pair with pre-execution hooks/containers)* |
| [tools/runtime/audit-logger.mjs](runtime/audit-logger.mjs) | Audit Logger | Secret/PII-redacting (`summary` + `model_id`), schema-validated, dead-PID lock-recovering, SHA-256 hash-chained JSONL logger with external anchor checkpoint support |
| [tools/simulate/run-e2e-simulation.mjs](simulate/run-e2e-simulation.mjs) | E2E Simulator | Reproducible 12-step offline E2E simulation using real Ed25519 approvals + 10 negative guard tests *(deterministic simulation, NOT live multi-model execution)* |
| [tools/eval/run-offline-eval.mjs](eval/run-offline-eval.mjs) | Evaluation Harness | Calculates Citation Accuracy, Critical MUST Recall, Precision/Recall, FP/FN, Hallucinated ID Rate, Finite PI Bypass Rate, and Cross-Agent Consistency |
| [tools/lib/yaml-lite.mjs](lib/yaml-lite.mjs) | Shared Utility | Zero-dependency YAML and Markdown frontmatter parser |

## Running the Full Offline Verification Suite

```bash
node tools/validate/validate-repo.mjs
node tools/validate/test-phase4-contracts.mjs
node tools/validate/test-adapter-sync.mjs
node tools/validate/test-runtime-guards.mjs
node tools/validate/test-security-remediation.mjs
node tools/simulate/run-e2e-simulation.mjs
node tools/eval/run-offline-eval.mjs
```
