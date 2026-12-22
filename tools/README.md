# Automation, Validation, Runtime Guards & Evaluation Tools (`tools/`)

Zero-dependency Node.js (18+, CI pinned to `22.14.0`) automation suite supporting repository governance, adapter lifecycle management, runtime handoff enforcement, tamper-evident audit logging, offline E2E simulation, and deterministic evaluation.

> **Four Control Layers (Never Conflate):**
> 1. **Policy exists:** Standards, Agents, Workflows, MCP/Model YAML policies.
> 2. **Configuration is generated:** Adapter projections (`.claude/agents/`, `.agents/agents/`, `AGENTS.md`) & sandbox/MCP templates.
> 3. **Runtime enforcement is installed:** Post-handoff guards (`verify-handoff.mjs`), opt-in pre-execution Claude `PreToolUse` hooks (`configs/sandbox/claude-write-scope-hook.mjs`), and Antigravity `define_subagent` boolean flags.
> 4. **Host sandbox is verified:** Requires explicit OS/container verification on the target host (remains `NOT VERIFIED` on unsandboxed workstations).

## Tool Inventory

| Script | Category | Purpose |
|---|---|---|
| [tools/validate/validate-repo.mjs](validate/validate-repo.mjs) | Validation | Validates all 9 JSON Schemas, 31 Standards, 8 Agents, 11 Skills, 7 Workflows, 8 Profiles, MCP/Model policies, sandbox & MCP templates, registry parity, and all Markdown links |
| [tools/validate/test-phase4-contracts.mjs](validate/test-phase4-contracts.mjs) | Contract Tests | Draft 2020-12 positive/negative schema tests, handoff envelope fixtures, golden/PI corpus integrity, and adapter projection assertions |
| [tools/validate/test-adapter-sync.mjs](validate/test-adapter-sync.mjs) | Adapter Regression | Deterministic profile-switch tests (Scenarios A–I): stale managed file cleanup, user-file preservation, modified-file conflict detection, `--check` drift, path traversal defense |
| [tools/validate/test-runtime-guards.mjs](validate/test-runtime-guards.mjs) | Runtime Guard Tests | Tests workflow transition & cycle guards, write-path & special-agent boundaries, external HITL approval verification, secret/PII redaction, and 10 hash-chain audit tamper tests |
| [tools/sync/sync-standards.mjs](sync/sync-standards.mjs) | Distribution CLI | Profile sync & `--check` drift CLI with explicit `SYNC_MANIFEST.json` ownership tracking, safe obsolete managed-file pruning, and conflict preservation |
| [tools/runtime/verify-handoff.mjs](runtime/verify-handoff.mjs) | Runtime Guard | Zero-dependency envelope, workflow transition/cycle, fail-closed changed-path, and external human approval verifier *(post-handoff verification; pair with pre-execution hooks/sandboxes for prevention)* |
| [tools/runtime/audit-logger.mjs](runtime/audit-logger.mjs) | Audit Logger | Secret/PII-redacting, schema-validated, lockfile-serialized, SHA-256 hash-chained JSONL logger & tamper detector *(local tamper evidence; external WORM required for full immutability)* |
| [tools/simulate/run-e2e-simulation.mjs](simulate/run-e2e-simulation.mjs) | E2E Simulator | Reproducible 12-step offline E2E simulation ("New Project Management API Feature") + 10 negative guard tests *(deterministic mock simulation, NOT live multi-model execution)* |
| [tools/eval/run-offline-eval.mjs](eval/run-offline-eval.mjs) | Evaluation Harness | Calculates Citation Accuracy, Critical MUST Recall, Precision/Recall, FP/FN, Hallucinated ID Rate, Finite PI Bypass Rate, and Cross-Agent Consistency |
| [tools/lib/yaml-lite.mjs](lib/yaml-lite.mjs) | Shared Utility | Zero-dependency YAML and Markdown frontmatter parser |

## Running the Full Offline Verification Suite

```bash
node tools/validate/validate-repo.mjs
node tools/validate/test-phase4-contracts.mjs
node tools/validate/test-adapter-sync.mjs
node tools/validate/test-runtime-guards.mjs
node tools/simulate/run-e2e-simulation.mjs
node tools/eval/run-offline-eval.mjs
```
