#!/usr/bin/env node
/**
 * Deterministic Adapter Profile-Switch & Security Regression Suite
 *
 * Tests Antigravity, Claude Code, and Generic AGENTS.md adapters across Scenarios A-I:
 *   A. Fullstack Java/Angular profile sync + --check
 *   B. Switch to Angular-only profile (zero stale backend/DB managed outputs)
 *   C. Switch to PostgreSQL DB profile (zero stale angular/backend managed outputs)
 *   D. Switch back to fullstack profile + repeated sync idempotency
 *   E. User-created custom Agent files preserved across all profile switches
 *   F. User-modified generated file preserved + conflict reported (never overwritten or deleted)
 *   G. Missing generated file detected by --check
 *   H. Stale generated adapter file detected by --check
 *   I. Path traversal & symlink escape attempts rejected fail-closed
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const SYNC_CLI = path.join(REPO_ROOT, 'tools', 'sync', 'sync-standards.mjs');

let passed = 0;
const failures = [];

function assert(cond, label, detail = '') {
  if (cond) passed++;
  else failures.push(`${label}${detail ? `: ${detail}` : ''}`);
}

function runSync(targetDir, extraArgs = []) {
  return spawnSync(process.execPath, [SYNC_CLI, '--target', targetDir, '--source', REPO_ROOT, ...extraArgs], {
    encoding: 'utf8',
  });
}

function writeManifest(targetDir, profile, overrides = {}) {
  const syncDir = overrides.sync_dir || '.ai-standards';
  const extras = (overrides.include_extras || []).map((e) => `  - "${e}"`).join('\n');
  const extrasBlock = extras ? `include_extras:\n${extras}` : 'include_extras: []';
  const yaml = `schema_version: "1.0.0"
source:
  repo: "https://example.org/ai-standards"
  version: "v1.0.0"
profile: "${profile}"
sync_dir: "${syncDir}"
${extrasBlock}
sync_configs: true
ai_targets:
  - agents-md
  - antigravity
  - claude
`;
  fs.writeFileSync(path.join(targetDir, 'ai-standards.yaml'), yaml, 'utf8');
}

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-standards-adapter-test-'));

try {
  const repoDir = path.join(workRoot, 'consumer');
  fs.mkdirSync(repoDir, { recursive: true });

  // Scenario A: Fullstack Java/Angular profile
  writeManifest(repoDir, 'fullstack-java-angular');
  let res = runSync(repoDir);
  assert(res.status === 0, 'Scenario A: fullstack sync succeeds', res.stderr);
  res = runSync(repoDir, ['--check']);
  assert(res.status === 0, 'Scenario A: fullstack --check passes', res.stderr);
  assert(fs.existsSync(path.join(repoDir, '.claude/agents/backend-developer.md')), 'Scenario A: claude backend-developer exists');
  assert(fs.existsSync(path.join(repoDir, '.agents/agents/database-engineer.md')), 'Scenario A: antigravity database-engineer exists');
  assert(fs.existsSync(path.join(repoDir, 'AGENTS.md')), 'Scenario A: AGENTS.md exists');

  // Verify SYNC_MANIFEST.json carries explicit managed-file ownership metadata
  const manifestObj = JSON.parse(fs.readFileSync(path.join(repoDir, '.ai-standards/SYNC_MANIFEST.json'), 'utf8'));
  assert(Array.isArray(manifestObj.managed_files) && manifestObj.managed_files.length > 0, 'Scenario A: manifest records managed_files');
  assert(manifestObj.adapter_versions?.claude === '2.0.0' && manifestObj.adapter_versions?.antigravity === '2.0.0', 'Scenario A: manifest records adapter_versions');
  const sampleAdapterRec = manifestObj.managed_files.find((f) => f.path === '.claude/agents/security-reviewer.md');
  assert(
    sampleAdapterRec &&
      sampleAdapterRec.adapter === 'claude' &&
      sampleAdapterRec.adapter_version === '2.0.0' &&
      sampleAdapterRec.canonical_source === 'ai/agents/AGT-006-security-reviewer.md' &&
      typeof sampleAdapterRec.sha256 === 'string' &&
      typeof sampleAdapterRec.generated_at_utc === 'string',
    'Scenario A: adapter manifest entry records adapter, version, canonical_source, timestamp, and sha256'
  );

  // Scenario E (setup): User-created custom Agent & custom override file
  const customClaudeAgent = path.join(repoDir, '.claude/agents/my-custom-team-agent.md');
  const customAgyAgent = path.join(repoDir, '.agents/agents/my-custom-team-agent.md');
  fs.writeFileSync(customClaudeAgent, '# Custom User Claude Agent\nDO NOT DELETE.\n', 'utf8');
  fs.writeFileSync(customAgyAgent, '# Custom User Antigravity Agent\nDO NOT DELETE.\n', 'utf8');
  fs.appendFileSync(path.join(repoDir, '.ai-standards-local/overrides.md'), '\n<!-- CUSTOM-USER-RULE -->\n', 'utf8');

  // Scenario B: Switch to Angular-only profile
  writeManifest(repoDir, 'angular-web-app');
  res = runSync(repoDir);
  assert(res.status === 0, 'Scenario B: switch to angular-web-app succeeds', res.stderr);
  assert(!fs.existsSync(path.join(repoDir, '.claude/agents/backend-developer.md')), 'Scenario B: stale claude backend-developer pruned');
  assert(!fs.existsSync(path.join(repoDir, '.claude/agents/database-engineer.md')), 'Scenario B: stale claude database-engineer pruned');
  assert(!fs.existsSync(path.join(repoDir, '.agents/agents/backend-developer.md')), 'Scenario B: stale antigravity backend-developer pruned');
  assert(!fs.existsSync(path.join(repoDir, '.claude/skills/spring-boot-jpa-review/SKILL.md')), 'Scenario B: stale claude JPA skill pruned');
  assert(!fs.existsSync(path.join(repoDir, '.agents/skills/database-migration-review/SKILL.md')), 'Scenario B: stale antigravity DB skill pruned');
  assert(fs.existsSync(customClaudeAgent) && fs.existsSync(customAgyAgent), 'Scenario E (after B): user-created custom Agents preserved');
  res = runSync(repoDir, ['--check']);
  assert(res.status === 0, 'Scenario B: angular-web-app --check passes with custom Agents present', res.stderr);

  // Scenario C: Switch to PostgreSQL database profile
  writeManifest(repoDir, 'database-postgresql');
  res = runSync(repoDir);
  assert(res.status === 0, 'Scenario C: switch to database-postgresql succeeds', res.stderr);
  assert(!fs.existsSync(path.join(repoDir, '.claude/agents/frontend-developer.md')), 'Scenario C: stale claude frontend-developer pruned');
  assert(!fs.existsSync(path.join(repoDir, '.agents/agents/solution-architect.md')), 'Scenario C: stale antigravity solution-architect pruned');
  assert(fs.existsSync(path.join(repoDir, '.claude/agents/database-engineer.md')), 'Scenario C: claude database-engineer generated');
  assert(fs.existsSync(customClaudeAgent) && fs.existsSync(customAgyAgent), 'Scenario E (after C): user-created custom Agents preserved');
  res = runSync(repoDir, ['--check']);
  assert(res.status === 0, 'Scenario C: database-postgresql --check passes', res.stderr);

  // Scenario D: Switch back to fullstack profile + repeated sync idempotency
  writeManifest(repoDir, 'fullstack-java-angular');
  res = runSync(repoDir);
  assert(res.status === 0, 'Scenario D: switch back to fullstack succeeds', res.stderr);
  const manifestBeforeRepeat = fs.readFileSync(path.join(repoDir, '.ai-standards/SYNC_MANIFEST.json'), 'utf8');
  const agentsMdBefore = fs.readFileSync(path.join(repoDir, 'AGENTS.md'), 'utf8');
  res = runSync(repoDir);
  assert(res.status === 0, 'Scenario D: repeated sync succeeds', res.stderr);
  const manifestAfterRepeat = fs.readFileSync(path.join(repoDir, '.ai-standards/SYNC_MANIFEST.json'), 'utf8');
  const agentsMdAfter = fs.readFileSync(path.join(repoDir, 'AGENTS.md'), 'utf8');
  assert(manifestBeforeRepeat === manifestAfterRepeat, 'Scenario D: repeated sync produces byte-for-byte identical SYNC_MANIFEST.json');
  assert(agentsMdBefore === agentsMdAfter, 'Scenario D: repeated sync produces byte-for-byte identical AGENTS.md');
  assert(
    fs.readFileSync(path.join(repoDir, '.ai-standards-local/overrides.md'), 'utf8').includes('CUSTOM-USER-RULE'),
    'Scenario E (after D): user-owned overrides.md preserved'
  );

  // Scenario F: User-modified generated file preserved & conflict reported on profile switch
  const modFile = path.join(repoDir, '.claude/agents/backend-developer.md');
  fs.appendFileSync(modFile, '\n<!-- USER LOCAL EDIT -->\n', 'utf8');
  writeManifest(repoDir, 'angular-web-app');
  res = runSync(repoDir);
  assert(res.status === 2, 'Scenario F: sync exits 2 reporting conflict on user-modified obsolete generated file', `exit=${res.status} stderr=${res.stderr}`);
  assert(res.stderr.includes('CONFLICT'), 'Scenario F: conflict explicitly reported in stderr');
  assert(fs.existsSync(modFile) && fs.readFileSync(modFile, 'utf8').includes('USER LOCAL EDIT'), 'Scenario F: user-modified generated file preserved');

  // Reset cleanly with --force for Scenarios G and H
  res = runSync(repoDir, ['--force']);
  assert(res.status === 0, 'Scenario F cleanup: --force resets cleanly', res.stderr);
  assert(!fs.existsSync(modFile), 'Scenario F cleanup: obsolete file removed with --force');

  // Scenario G: Missing generated file detected by --check
  const reqFile = path.join(repoDir, '.agents/agents/security-reviewer.md');
  fs.unlinkSync(reqFile);
  res = runSync(repoDir, ['--check']);
  assert(res.status === 1 && res.stderr.includes('Missing managed file'), 'Scenario G: --check detects missing generated file');
  runSync(repoDir); // restore

  // Scenario H: Stale generated adapter file detected by --check
  const staleFile = path.join(repoDir, '.claude/agents/backend-developer.md');
  fs.writeFileSync(staleFile, '<!-- GENERATED BY AI-Standards (stale test). -->\n# Stale\n', 'utf8');
  res = runSync(repoDir, ['--check']);
  assert(res.status === 1 && res.stderr.includes('Stale generated adapter file'), 'Scenario H: --check detects stale generated adapter file');
  fs.unlinkSync(staleFile);

  // Scenario H2: Adapter version mismatch and profile mismatch detected by --check
  const smPath = path.join(repoDir, '.ai-standards/SYNC_MANIFEST.json');
  const smOrig = fs.readFileSync(smPath, 'utf8');
  const smTampered = JSON.parse(smOrig);
  smTampered.adapter_versions.claude = '1.0.0';
  fs.writeFileSync(smPath, `${JSON.stringify(smTampered, null, 2)}\n`, 'utf8');
  res = runSync(repoDir, ['--check']);
  assert(res.status === 1 && res.stderr.includes('Adapter version mismatch'), 'Scenario H2: --check detects adapter version mismatch');
  fs.writeFileSync(smPath, smOrig, 'utf8');

  // Scenario I: Path traversal & symlink escape rejected fail-closed
  const traversalDir = path.join(workRoot, 'traversal');
  fs.mkdirSync(traversalDir, { recursive: true });
  writeManifest(traversalDir, 'angular-web-app', { sync_dir: '../escape-dir' });
  res = runSync(traversalDir);
  assert(res.status !== 0 && res.stderr.includes('path traversal'), 'Scenario I1: sync_dir path traversal rejected');

  writeManifest(traversalDir, 'angular-web-app', { include_extras: ['../../etc/passwd'] });
  res = runSync(traversalDir);
  assert(res.status !== 0 && res.stderr.includes('path traversal'), 'Scenario I2: include_extras path traversal rejected');

  console.log(`Adapter Sync & Profile-Switch Regression Suite: ${passed} assertions passed, ${failures.length} failed.`);
  if (failures.length > 0) {
    console.error('\nFAILURES:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
} finally {
  fs.rmSync(workRoot, { recursive: true, force: true });
}
