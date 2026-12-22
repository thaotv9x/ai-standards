# Automation Tools

Zero-dependency Node.js (18+) automation scripts supporting repository quality gates and multi-project distribution.

## 1. Repository Validator (`tools/validate/validate-repo.mjs`)

Validates JSON schemas, Core & Stack standard frontmatter, AI Skill frontmatter, `governance/standard-id-registry.yaml` parity, `profiles/*.yaml` paths, and all internal relative Markdown links.

```bash
node tools/validate/validate-repo.mjs
```

## 2. Profile Sync & Drift-Check CLI (`tools/sync/sync-standards.mjs`)

Syncs only the selected profile's subset of `AI-Standards` into a consumer repository (default `.ai-standards/`), generates `.ai-standards/INDEX.md` and `.ai-standards/SYNC_MANIFEST.json`, runs configured adapters (`agents-md`, `antigravity`, `claude`), and scaffolds `.ai-standards-local/overrides.md` if missing.

```bash
# Preview planned files without writing
node tools/sync/sync-standards.mjs --target /path/to/consumer-repo --dry-run

# Sync standards and generate AI tool adapters
node tools/sync/sync-standards.mjs --target /path/to/consumer-repo

# Verify zero drift in consumer repository CI (exits 1 if out of sync)
node tools/sync/sync-standards.mjs --target /path/to/consumer-repo --check
```

## 3. Shared Utility (`tools/lib/yaml-lite.mjs`)

Minimal, zero-dependency YAML and frontmatter parser used by both validation and sync scripts.
