#!/usr/bin/env node
/**
 * AI-Standards Profile Sync & Drift-Check CLI
 *
 * Usage:
 *   node tools/sync/sync-standards.mjs --target <consumer-repo-dir> [--manifest <path>] [--source <ai-standards-dir>] [--dry-run] [--check]
 *
 * Features:
 * - Reads consumer repo `ai-standards.yaml` and validates required contract fields.
 * - Resolves ONLY the selected profile subset + include_extras - exclude.
 * - Syncs canonical files (standards, agents, skills, workflows, orchestration/model/MCP policies, schemas, templates, configs) into `<target>/<sync_dir>` (default `.ai-standards/`).
 * - Generates tailored `<sync_dir>/INDEX.md` and `<sync_dir>/SYNC_MANIFEST.json`.
 * - Runs configured adapters (`agents-md`, `antigravity`, `claude`).
 * - Creates starter local override file only if missing (never overwrites user overrides).
 * - `--check` verifies zero drift in consumer CI (exits 1 if out of sync).
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extractFrontmatter, parseYaml } from '../lib/yaml-lite.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_SOURCE_ROOT = path.resolve(__dirname, '..', '..');

function parseArgs(argv) {
  const args = {
    target: process.cwd(),
    manifest: null,
    source: DEFAULT_SOURCE_ROOT,
    dryRun: false,
    check: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target' && argv[i + 1]) args.target = path.resolve(argv[++i]);
    else if (a === '--manifest' && argv[i + 1]) args.manifest = path.resolve(argv[++i]);
    else if (a === '--source' && argv[i + 1]) args.source = path.resolve(argv[++i]);
    else if (a === '--dry-run') args.dryRun = true;
    else if (a === '--check') args.check = true;
    else if (a === '--help' || a === '-h') {
      console.log(
        'Usage: node sync-standards.mjs --target <dir> [--manifest <file>] [--source <ai-standards-dir>] [--dry-run] [--check]'
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  if (!args.manifest) {
    args.manifest = path.join(args.target, 'ai-standards.yaml');
  }
  return args;
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function walkFiles(dir) {
  const files = [];
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.gitkeep') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(full));
    else files.push(full);
  }
  return files;
}

function validateManifest(manifest) {
  const errs = [];
  if (!manifest.schema_version) errs.push('Missing schema_version');
  if (!manifest.source?.repo) errs.push('Missing source.repo');
  if (!manifest.source?.version || !/^v\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/.test(manifest.source.version)) {
    errs.push('source.version must be a valid SemVer Git tag (e.g., v1.0.0)');
  }
  if (!manifest.profile) errs.push('Missing profile');
  if (!Array.isArray(manifest.ai_targets) || manifest.ai_targets.length === 0) {
    errs.push('ai_targets must be a non-empty array');
  }
  const allowedTargets = new Set(['agents-md', 'antigravity', 'claude']);
  for (const t of manifest.ai_targets || []) {
    if (!allowedTargets.has(t)) errs.push(`Unsupported ai_target: ${t}`);
  }
  if (errs.length > 0) {
    throw new Error(`Invalid ai-standards.yaml:\n  - ${errs.join('\n  - ')}`);
  }
}

function collectFilesFromEntry(sourceRoot, relEntry) {
  const full = path.join(sourceRoot, relEntry);
  if (!fs.existsSync(full)) {
    throw new Error(`Referenced path not found in AI-Standards source: ${relEntry}`);
  }
  const stat = fs.statSync(full);
  if (stat.isDirectory()) {
    return walkFiles(full).map((f) => toPosix(path.relative(sourceRoot, f)));
  }
  return [toPosix(relEntry)];
}

function buildLocalIndex({ manifest, profile, standards, agents, skills, workflows, templates, configs, overridesFile }) {
  const stdLines = standards
    .map((s) => `| \`${s.id}\` | ${s.layer} | ${s.title} | [${s.relPath}](${s.relPath}) |`)
    .join('\n');
  const agtLines = agents
    .map((a) => `| \`${a.id}\` | \`${a.name}\` | \`${a.role_type}\` | \`${a.permission_tier}\` | [${a.relPath}](${a.relPath}) |`)
    .join('\n');
  const skillLines = skills
    .map((sk) => `| \`${sk.id}\` | \`${sk.name}\` | [${sk.relPath}](${sk.relPath}) |`)
    .join('\n');
  const wfLines = workflows
    .map((wf) => `| \`${wf.id}\` | ${wf.title} | [${wf.relPath}](${wf.relPath}) |`)
    .join('\n');
  const tplLines = templates.map((t) => `- [${t}](${t})`).join('\n');
  const cfgLines = configs.length > 0 ? configs.map((c) => `- \`${c}\``).join('\n') : '- *(Config sync disabled in manifest)*';

  return `<!-- GENERATED BY AI-Standards sync. DO NOT EDIT MANUALLY. -->
# Synced AI-Standards Index

- **Pinned Version:** \`${manifest.source.version}\`
- **Profile:** \`${profile.name}\` (${profile.stacks.join(', ')})
- **Operating Principles:** [ai/principles/ai-operating-principles.md](ai/principles/ai-operating-principles.md)
- **Execution & Handoff Model:** [ai/orchestration/execution-and-handoff-model.md](ai/orchestration/execution-and-handoff-model.md)
- **Model Capability Policy:** [ai/models/model-capability-policy.yaml](ai/models/model-capability-policy.yaml)
- **MCP & Tool Permission Policy:** [ai/mcp/tool-permission-policy.yaml](ai/mcp/tool-permission-policy.yaml)
- **Task Envelope Schema:** [schemas/task-envelope.schema.json](schemas/task-envelope.schema.json)
- **Local Project Overrides:** \`${overridesFile}\`

## Standards

| ID | Layer | Title | File |
|---|---|---|---|
${stdLines}

## Canonical AI Agents

| ID | Name | Role | Permission Tier | File |
|---|---|---|---|---|
${agtLines || '| *(None)* | — | — | — | — |'}

## AI Skills

| ID | Name | File |
|---|---|---|
${skillLines}

## Workflows

| ID | Title | File |
|---|---|---|
${wfLines}

## Templates

${tplLines || '- *(None)*'}

## Synced Executable Configs

${cfgLines}
`;
}

function buildStarterOverrides(manifest, profile) {
  return `# Local Project Overrides

- **AI-Standards Version:** \`${manifest.source.version}\`
- **Profile:** \`${profile.name}\`

Record controlled project-specific deviations from \`AI-Standards\` here instead of editing files inside \`.ai-standards/\`.

- Overriding a \`SHOULD\` / \`MAY\` rule requires brief rationale and tech lead approval.
- Overriding a \`MUST\` rule requires a project ADR, an explicit review/expiration date, and domain owner sign-off.

## Active Overrides

| Standard ID & Rule | Scope | Rationale | ADR / Approval | Review Date |
|---|---|---|---|---|
| *(None)* | — | — | — | — |
`;
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(args.manifest)) {
    throw new Error(`Manifest file not found: ${args.manifest}`);
  }

  const manifest = parseYaml(fs.readFileSync(args.manifest, 'utf8'));
  validateManifest(manifest);

  const syncDir = manifest.sync_dir || '.ai-standards';
  const overridesFile = manifest.overrides_file || '.ai-standards-local/overrides.md';
  const excludeSet = new Set(manifest.exclude || []);

  const profilePath = path.join(args.source, 'profiles', `${manifest.profile}.yaml`);
  if (!fs.existsSync(profilePath)) {
    throw new Error(`Profile "${manifest.profile}" not found at ${profilePath}`);
  }
  const profile = parseYaml(fs.readFileSync(profilePath, 'utf8'));
  const inc = profile.include || {};

  // 1. Resolve canonical files to copy into <syncDir>
  const relFileSet = new Set([
    'ai/principles/ai-operating-principles.md',
    'ai/orchestration/execution-and-handoff-model.md',
    'ai/models/model-capability-policy.yaml',
    'ai/mcp/tool-permission-policy.yaml',
    'schemas/task-envelope.schema.json',
  ]);

  for (const domain of inc.core_domains || []) {
    for (const f of collectFilesFromEntry(args.source, `standards/core/${domain}`)) {
      relFileSet.add(f);
    }
  }
  for (const listKey of ['stacks', 'agents', 'skills', 'workflows', 'templates']) {
    for (const entry of inc[listKey] || []) {
      for (const f of collectFilesFromEntry(args.source, entry)) {
        relFileSet.add(f);
      }
    }
  }
  if (manifest.sync_configs === true) {
    for (const entry of inc.configs || []) {
      for (const f of collectFilesFromEntry(args.source, entry)) {
        relFileSet.add(f);
      }
    }
  }
  for (const extra of manifest.include_extras || []) {
    for (const f of collectFilesFromEntry(args.source, extra)) {
      relFileSet.add(f);
    }
  }

  const selectedFiles = [...relFileSet].filter((f) => !excludeSet.has(f)).sort();

  // 2. Parse metadata for index & adapters
  const standards = [];
  const agents = [];
  const skills = [];
  const workflows = [];
  const templates = [];
  const configs = [];

  const desiredOutputs = new Map();

  for (const rel of selectedFiles) {
    const srcFull = path.join(args.source, rel);
    const content = fs.readFileSync(srcFull, 'utf8');
    desiredOutputs.set(`${syncDir}/${rel}`, content);

    if (rel.startsWith('standards/') && path.basename(rel).startsWith('STD-')) {
      const parsed = extractFrontmatter(content);
      if (parsed?.data) {
        standards.push({ ...parsed.data, relPath: rel });
      }
    } else if (rel.startsWith('ai/agents/') && path.basename(rel).startsWith('AGT-')) {
      const parsed = extractFrontmatter(content);
      if (parsed?.data) {
        agents.push({ ...parsed.data, relPath: rel });
      }
    } else if (rel.startsWith('ai/skills/') && path.basename(rel).startsWith('SKL-')) {
      const parsed = extractFrontmatter(content);
      if (parsed?.data) {
        skills.push({ ...parsed.data, relPath: rel });
      }
    } else if (rel.startsWith('workflows/') && rel.endsWith('.md') && path.basename(rel) !== 'README.md') {
      const parsed = extractFrontmatter(content);
      if (parsed?.data?.id && parsed?.data?.title) {
        workflows.push({ ...parsed.data, relPath: rel });
      } else {
        const titleMatch = content.match(/^#\s+(WF-\d+):\s+(.+)$/m);
        workflows.push({
          id: titleMatch ? titleMatch[1] : path.basename(rel, '.md'),
          title: titleMatch ? titleMatch[2].trim() : path.basename(rel, '.md'),
          relPath: rel,
        });
      }
    } else if (rel.startsWith('templates/')) {
      templates.push(rel);
    } else if (rel.startsWith('configs/')) {
      configs.push(rel);
    }
  }

  standards.sort((a, b) => a.id.localeCompare(b.id));
  agents.sort((a, b) => a.id.localeCompare(b.id));
  skills.sort((a, b) => a.id.localeCompare(b.id));
  workflows.sort((a, b) => a.id.localeCompare(b.id));

  // 3. Build generated INDEX.md inside <syncDir>
  const localIndex = buildLocalIndex({
    manifest,
    profile,
    standards,
    agents,
    skills,
    workflows,
    templates,
    configs,
    overridesFile,
  });
  desiredOutputs.set(`${syncDir}/INDEX.md`, localIndex);

  // 4. Execute configured adapters
  const adapterCtx = {
    syncDir,
    manifest,
    profile,
    standards,
    agents,
    skills,
    workflows,
    templates,
    configs,
    overridesFile,
  };

  for (const targetName of manifest.ai_targets) {
    const adapterPath = path.join(args.source, 'adapters', targetName, 'adapter.mjs');
    if (!fs.existsSync(adapterPath)) {
      throw new Error(`Adapter not found: ${adapterPath}`);
    }
    const mod = await import(pathToFileURL(adapterPath).href);
    const rendered = mod.render(adapterCtx);
    for (const [outRel, outContent] of Object.entries(rendered)) {
      desiredOutputs.set(toPosix(outRel), outContent);
    }
  }

  // 5. Build deterministic SYNC_MANIFEST.json
  const fileHashes = {};
  for (const [relOut, content] of [...desiredOutputs.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    fileHashes[relOut] = sha256(content);
  }
  const syncManifestObj = {
    schema_version: manifest.schema_version,
    source_repo: manifest.source.repo,
    version: manifest.source.version,
    profile: profile.name,
    ai_targets: manifest.ai_targets,
    file_count: Object.keys(fileHashes).length,
    files: fileHashes,
  };
  desiredOutputs.set(`${syncDir}/SYNC_MANIFEST.json`, `${JSON.stringify(syncManifestObj, null, 2)}\n`);

  // 6. Execute mode: --check, --dry-run, or write
  if (args.check) {
    const drift = [];
    for (const [relOut, expectedContent] of desiredOutputs.entries()) {
      const destFull = path.join(args.target, relOut);
      if (!fs.existsSync(destFull)) {
        drift.push(`Missing file: ${relOut}`);
      } else {
        const actual = fs.readFileSync(destFull, 'utf8');
        if (actual !== expectedContent) {
          drift.push(`Modified/drifted file: ${relOut}`);
        }
      }
    }
    // Check for stale files left inside <syncDir>
    const syncFullDir = path.join(args.target, syncDir);
    for (const diskFile of walkFiles(syncFullDir)) {
      const rel = toPosix(path.relative(args.target, diskFile));
      if (!desiredOutputs.has(rel)) {
        drift.push(`Stale unexpected file in ${syncDir}: ${rel}`);
      }
    }
    if (drift.length > 0) {
      console.error(`DRIFT DETECTED (${drift.length} issue(s)):`);
      for (const d of drift) console.error(`  - ${d}`);
      process.exit(1);
    }
    console.log(`SYNC CHECK PASSED: ${desiredOutputs.size} files match profile "${profile.name}" (${manifest.source.version}).`);
    return;
  }

  if (args.dryRun) {
    console.log(`[DRY-RUN] Profile "${profile.name}" (${manifest.source.version}) -> ${args.target}`);
    console.log(`[DRY-RUN] Would write ${desiredOutputs.size} files:`);
    for (const relOut of [...desiredOutputs.keys()].sort()) {
      console.log(`  - ${relOut}`);
    }
    return;
  }

  // Clean <syncDir> before writing fresh synced snapshot so removed standards don't linger
  const syncFullDir = path.join(args.target, syncDir);
  if (fs.existsSync(syncFullDir)) {
    fs.rmSync(syncFullDir, { recursive: true, force: true });
  }

  for (const [relOut, content] of desiredOutputs.entries()) {
    const destFull = path.join(args.target, relOut);
    fs.mkdirSync(path.dirname(destFull), { recursive: true });
    fs.writeFileSync(destFull, content, 'utf8');
  }

  // Create starter overrides file ONLY if missing
  const overridesFull = path.join(args.target, overridesFile);
  if (!fs.existsSync(overridesFull)) {
    fs.mkdirSync(path.dirname(overridesFull), { recursive: true });
    fs.writeFileSync(overridesFull, buildStarterOverrides(manifest, profile), 'utf8');
  }

  console.log(
    `SYNC COMPLETE: ${desiredOutputs.size} files synced for profile "${profile.name}" (${manifest.source.version}) -> ${args.target}`
  );
}

run().catch((err) => {
  console.error(`SYNC ERROR: ${err.message}`);
  process.exit(1);
});
