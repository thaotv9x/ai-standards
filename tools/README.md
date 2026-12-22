# Automation Tools

Zero-dependency Node.js (18+) automation scripts supporting repository quality gates, Phase 4 contract verification, and multi-project distribution.

## 1. Repository Validator (`tools/validate/validate-repo.mjs`)

Validates all 8 JSON Schemas (Draft 2020-12), 31 Core & Stack Standards, 8 Canonical Agents (including strict read-only reviewer/orchestrator permission boundaries), 11 AI Skills, 7 SDLC Workflows (`max_repair_attempts <= 2`), MCP & Model Policies, Evaluation Benchmark JSON syntax, bidirectional `governance/standard-id-registry.yaml` parity, all 8 `profiles/*.yaml`, and every internal relative Markdown link.

```bash
node tools/validate/validate-repo.mjs
```

## 2. Phase 4 Contract, Fixture & Adapter Test Suite (`tools/validate/test-phase4-contracts.mjs`)

Runs deterministic offline positive and negative JSON Schema tests (Agent, Workflow, MCP Policy, Task/Result Envelopes), validates golden standards fixtures and the finite prompt-injection regression corpus, and asserts adapter projection determinism and tool-layer read-only enforcement across `agents-md`, `antigravity`, and `claude`.

```bash
node tools/validate/test-phase4-contracts.mjs
```

## 3. Profile Sync & Drift-Check CLI (`tools/sync/sync-standards.mjs`)

Syncs only the selected profile's subset of `AI-Standards` (standards, agents, skills, workflows, orchestration/model/MCP policies, task-envelope schema, templates, configs) into a consumer repository (default `.ai-standards/`), generates `.ai-standards/INDEX.md` and `.ai-standards/SYNC_MANIFEST.json`, runs configured adapters (`agents-md`, `antigravity`, `claude`), and scaffolds `.ai-standards-local/overrides.md` if missing.

```bash
# Preview planned files without writing
node tools/sync/sync-standards.mjs --target /path/to/consumer-repo --dry-run

# Sync standards and generate AI tool adapters
node tools/sync/sync-standards.mjs --target /path/to/consumer-repo

# Verify zero drift in consumer repository CI (exits 1 if out of sync)
node tools/sync/sync-standards.mjs --target /path/to/consumer-repo --check
```

## 4. Shared Utility (`tools/lib/yaml-lite.mjs`)

Minimal, zero-dependency YAML and frontmatter parser used by validation, testing, and sync scripts.
