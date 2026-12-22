#!/usr/bin/env node
/**
 * Phase 5 Security Remediation Regression Suite
 *
 * Zero-dependency automated tests verifying:
 *   Part A (20 HITL Cryptographic & Durable Replay Cases — Real Ed25519, NO mocking):
 *     1. Valid signed human approval
 *     2. Forged issuer_type
 *     3. Forged issued_by
 *     4. Missing signature
 *     5. Invalid signature
 *     6. Unknown signing key
 *     7. Revoked signing key (in registry & persistent ledger)
 *     8. Expired approval
 *     9. Revoked decision
 *    10. Reuse of consumed decision_id
 *    11. Concurrent replay attempts from 8 parallel OS processes (exactly 1 wins, 7 rejected)
 *    12. Missing expected task binding
 *    13. Missing expected workflow binding
 *    14. Missing expected action binding
 *    15. Missing expected target binding
 *    16. Commit/migration mismatch
 *    17. Environment mismatch
 *    18. Approval payload tampering after signing
 *    19. Persistent state corruption (fail-closed)
 *    20. Process interruption mid-consumption (partial/0-byte claim file blocks replay fail-closed)
 *
 *   Part B (Audit Logger Hardening):
 *     - Sensitive data redaction in model_id & summary (secrets, DB URIs, PATs, PII)
 *     - Tail truncation detection with external anchor checkpoint
 *     - Complete log replacement detection with external anchor checkpoint
 *     - Dead-PID stale lockfile crash recovery & live-PID lock non-stealing
 *
 *   Part C (Claude PreToolUse Write-Scope Hook):
 *     - Allowed writes, disallowed writes, path traversal, absolute paths, symlink/junction bypass,
 *       protected credential patterns (id_rsa, id_ed25519, .env, .aws), unsupported read tools,
 *       explicit Bash passthrough documentation test, malformed/empty input
 *
 *   Part D (Clean Sandboxed Workspace Stager):
 *     - Excludes .env, .env.local, .env.production, id_rsa, id_ed25519, *.pem, .aws/credentials,
 *       application-prod.yml, and symlinks to outside secrets while preserving normal project files.
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stageCleanWorkspace } from '../../configs/sandbox/stage-clean-workspace.mjs';
import {
  generateApprovalKeyPair,
  initApprovalLedger,
  revokeDecision,
  revokeSigningKey,
  signApprovalRecord,
  verifyAndConsumeApproval,
} from '../runtime/approval-store.mjs';
import {
  appendAuditRecord,
  verifyAuditChain,
  writeAnchorCheckpoint,
} from '../runtime/audit-logger.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const HOOK_PATH = path.join(REPO_ROOT, 'configs', 'sandbox', 'claude-write-scope-hook.mjs');

let passed = 0;
const failures = [];

function assert(cond, label, detail = '') {
  if (cond) passed++;
  else failures.push(`${label}${detail ? `: ${detail}` : ''}`);
}

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-standards-sec-remediation-'));

try {
  // =========================================================================
  // PART A: ALL 20 HITL CRYPTOGRAPHIC AUTHENTICITY & DURABLE REPLAY TESTS
  // =========================================================================
  const humanKey = generateApprovalKeyPair();
  const attackerKey = generateApprovalKeyPair();
  const revokedKey = generateApprovalKeyPair();

  const trustedKeyRegistry = {
    'KEY-HUMAN-01': {
      public_key_pem: humanKey.publicKeyPem,
      status: 'active',
      allowed_issuer_types: ['human-controller', 'github-codeowners'],
      allowed_issuers: ['lead-architect-human', 'sec-owner-human'],
    },
    'KEY-REVOKED-01': {
      public_key_pem: revokedKey.publicKeyPem,
      status: 'revoked',
      allowed_issuer_types: ['human-controller'],
      allowed_issuers: ['former-lead'],
    },
  };

  const ledgerDir = initApprovalLedger(path.join(tmpRoot, 'ledger-main'));
  const NOW = '2026-12-22T12:00:00Z';

  function makeExpected(overrides = {}) {
    return {
      task_id: 'TSK-SEC-001',
      workflow_id: 'WF-001',
      action: 'design-sign-off',
      target: 'specs/pm-tech-spec.md',
      commit_or_migration: 'ca9a429',
      environment: 'staging',
      ...overrides,
    };
  }

  function makeSignedApproval(decisionId, overrides = {}, keyPem = humanKey.privateKeyPem, keyId = 'KEY-HUMAN-01') {
    const payload = {
      decision_id: decisionId,
      issued_by: 'lead-architect-human',
      issuer_type: 'human-controller',
      task_id: 'TSK-SEC-001',
      workflow_id: 'WF-001',
      action: 'design-sign-off',
      target: 'specs/pm-tech-spec.md',
      commit_or_migration: 'ca9a429',
      environment: 'staging',
      issued_at: '2026-12-22T11:00:00Z',
      expires_at: '2026-12-22T18:00:00Z',
      signing_key_id: keyId,
      ...overrides,
    };
    return signApprovalRecord(payload, { privateKeyPem: keyPem, signingKeyId: payload.signing_key_id });
  }

  // 1. Valid signed human approval
  const apr1 = makeSignedApproval('APR-SEC-001');
  let res = verifyAndConsumeApproval({
    approvalRecord: apr1,
    expectedContext: makeExpected(),
    trustedKeyRegistry,
    ledgerDir,
    nowUtc: NOW,
  });
  assert(res.valid && res.consumed, 'HITL 1: valid Ed25519 signed human approval passes and consumes', res.errors.join('; '));

  // 2. Forged issuer_type (even if signed by attacker or unsigned)
  const forgedType = makeSignedApproval('APR-SEC-002', { issuer_type: 'agent' });
  res = verifyAndConsumeApproval({ approvalRecord: forgedType, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW });
  assert(!res.valid, 'HITL 2: forged issuer_type rejected');

  // 3. Forged issued_by (Agent ID or non-allowlisted user)
  const forgedByAgent = makeSignedApproval('APR-SEC-003A', { issued_by: 'AGT-001' });
  const forgedByUnlisted = makeSignedApproval('APR-SEC-003B', { issued_by: 'untrusted-user' });
  assert(!verifyAndConsumeApproval({ approvalRecord: forgedByAgent, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid, 'HITL 3a: forged AGT-001 issued_by rejected');
  assert(!verifyAndConsumeApproval({ approvalRecord: forgedByUnlisted, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid, 'HITL 3b: non-allowlisted issued_by rejected');

  // 4. Missing signature
  const unsigned = { ...makeSignedApproval('APR-SEC-004') };
  delete unsigned.signature_base64;
  res = verifyAndConsumeApproval({ approvalRecord: unsigned, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW });
  assert(!res.valid, 'HITL 4: missing signature rejected');

  // 5. Invalid signature (signed with wrong/attacker private key while claiming KEY-HUMAN-01)
  const badSig = makeSignedApproval('APR-SEC-005', {}, attackerKey.privateKeyPem, 'KEY-HUMAN-01');
  res = verifyAndConsumeApproval({ approvalRecord: badSig, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW });
  assert(!res.valid && res.errors.some((e) => e.includes('Invalid Ed25519 signature')), 'HITL 5: invalid Ed25519 signature rejected');

  // 6. Unknown signing key
  const unknownKeyApr = makeSignedApproval('APR-SEC-006', {}, attackerKey.privateKeyPem, 'KEY-UNKNOWN-99');
  res = verifyAndConsumeApproval({ approvalRecord: unknownKeyApr, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW });
  assert(!res.valid && res.errors.some((e) => e.includes('Unknown signing_key_id')), 'HITL 6: unknown signing key rejected');

  // 7. Revoked signing key (both registry status=revoked AND persistent ledger revocation)
  const regRevokedApr = makeSignedApproval('APR-SEC-007A', { issued_by: 'former-lead' }, revokedKey.privateKeyPem, 'KEY-REVOKED-01');
  assert(
    !verifyAndConsumeApproval({ approvalRecord: regRevokedApr, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid,
    'HITL 7a: revoked signing key in registry rejected'
  );
  const ledgerKeyRev = initApprovalLedger(path.join(tmpRoot, 'ledger-keyrev'));
  revokeSigningKey(ledgerKeyRev, 'KEY-HUMAN-01');
  assert(
    !verifyAndConsumeApproval({ approvalRecord: makeSignedApproval('APR-SEC-007B'), expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir: ledgerKeyRev, nowUtc: NOW }).valid,
    'HITL 7b: signing key revoked in persistent ledger rejected'
  );

  // 8. Expired approval
  const expiredApr = makeSignedApproval('APR-SEC-008', { expires_at: '2026-12-22T11:30:00Z' });
  res = verifyAndConsumeApproval({ approvalRecord: expiredApr, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW });
  assert(!res.valid && res.errors.some((e) => e.includes('expired')), 'HITL 8: expired approval rejected');

  // 9. Revoked decision
  const revApr = makeSignedApproval('APR-SEC-009');
  revokeDecision(ledgerDir, 'APR-SEC-009');
  res = verifyAndConsumeApproval({ approvalRecord: revApr, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW });
  assert(!res.valid && res.errors.some((e) => e.includes('revoked')), 'HITL 9: revoked decision rejected');

  // 10. Reuse of consumed decision_id (replaying apr1 from Test 1!)
  res = verifyAndConsumeApproval({ approvalRecord: apr1, expectedContext: makeExpected(), trustedKeyRegistry, ledgerDir, nowUtc: NOW });
  assert(!res.valid && res.errors.some((e) => e.includes('Replay rejected')), 'HITL 10: reuse of consumed decision_id rejected');

  // 11. Concurrent replay attempts from 8 parallel OS child processes (EXACTLY 1 MUST succeed, 7 MUST fail!)
  const raceApr = makeSignedApproval('APR-RACE-011');
  const raceRegistryFile = path.join(tmpRoot, 'race-registry.json');
  const raceAprFile = path.join(tmpRoot, 'race-apr.json');
  fs.writeFileSync(raceRegistryFile, JSON.stringify(trustedKeyRegistry), 'utf8');
  fs.writeFileSync(raceAprFile, JSON.stringify(raceApr), 'utf8');
  const approvalStoreUrl = pathToFileURL(path.join(REPO_ROOT, 'tools', 'runtime', 'approval-store.mjs')).href;

  const raceScript = `
    import fs from 'node:fs';
    import { verifyAndConsumeApproval } from ${JSON.stringify(approvalStoreUrl)};
    const apr = JSON.parse(fs.readFileSync(${JSON.stringify(raceAprFile)}, 'utf8'));
    const reg = JSON.parse(fs.readFileSync(${JSON.stringify(raceRegistryFile)}, 'utf8'));
    const r = verifyAndConsumeApproval({
      approvalRecord: apr,
      expectedContext: ${JSON.stringify(makeExpected())},
      trustedKeyRegistry: reg,
      ledgerDir: ${JSON.stringify(ledgerDir)},
      nowUtc: ${JSON.stringify(NOW)},
    });
    process.exit(r.valid ? 0 : 10);
  `;
  const raceOutcomes = await Promise.all(
    Array.from({ length: 8 }, () =>
      new Promise((resolve) => {
        const child = spawn(process.execPath, ['--input-type=module', '-e', raceScript], { stdio: 'ignore' });
        child.on('exit', (code) => resolve(code));
      })
    )
  );
  const winners = raceOutcomes.filter((c) => c === 0).length;
  const losers = raceOutcomes.filter((c) => c === 10).length;
  assert(winners === 1 && losers === 7, 'HITL 11: 8-process concurrent replay race allows exactly 1 consumer and rejects 7', `winners=${winners}, losers=${losers}`);

  // 12–15. Missing expected task, workflow, action, target bindings (MUST fail closed, never skip!)
  const aprBind = makeSignedApproval('APR-SEC-012');
  assert(!verifyAndConsumeApproval({ approvalRecord: aprBind, expectedContext: makeExpected({ task_id: '' }), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid, 'HITL 12: missing expected task binding fails closed');
  assert(!verifyAndConsumeApproval({ approvalRecord: aprBind, expectedContext: makeExpected({ workflow_id: '' }), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid, 'HITL 13: missing expected workflow binding fails closed');
  assert(!verifyAndConsumeApproval({ approvalRecord: aprBind, expectedContext: makeExpected({ action: '' }), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid, 'HITL 14: missing expected action binding fails closed');
  assert(!verifyAndConsumeApproval({ approvalRecord: aprBind, expectedContext: makeExpected({ target: '' }), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid, 'HITL 15: missing expected target binding fails closed');

  // 16. Commit/migration mismatch
  assert(
    !verifyAndConsumeApproval({ approvalRecord: aprBind, expectedContext: makeExpected({ commit_or_migration: 'deadbeef' }), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid,
    'HITL 16: commit/migration mismatch rejected'
  );

  // 17. Environment mismatch
  assert(
    !verifyAndConsumeApproval({ approvalRecord: aprBind, expectedContext: makeExpected({ environment: 'production' }), trustedKeyRegistry, ledgerDir, nowUtc: NOW }).valid,
    'HITL 17: environment mismatch rejected'
  );

  // 18. Approval payload tampering after signing
  const tamperedApr = { ...makeSignedApproval('APR-SEC-018'), target: 'specs/tampered.md' };
  res = verifyAndConsumeApproval({
    approvalRecord: tamperedApr,
    expectedContext: makeExpected({ target: 'specs/tampered.md' }),
    trustedKeyRegistry,
    ledgerDir,
    nowUtc: NOW,
  });
  assert(!res.valid && res.errors.some((e) => e.includes('Invalid Ed25519 signature')), 'HITL 18: post-signing payload tampering rejected');

  // 19. Persistent state corruption fails closed
  const corruptLedger = initApprovalLedger(path.join(tmpRoot, 'ledger-corrupt'));
  fs.writeFileSync(path.join(corruptLedger, 'revoked.json'), '{ CORRUPTED JSON !!!', 'utf8');
  res = verifyAndConsumeApproval({
    approvalRecord: makeSignedApproval('APR-SEC-019'),
    expectedContext: makeExpected(),
    trustedKeyRegistry,
    ledgerDir: corruptLedger,
    nowUtc: NOW,
  });
  assert(!res.valid && res.errors.some((e) => e.includes('Corrupted revocation state')), 'HITL 19: corrupted persistent revocation ledger fails closed');

  // 20. Process interruption during decision consumption (0-byte partial claim file left behind)
  const crashApr = makeSignedApproval('APR-CRASH-020');
  // Simulate crash right after atomic `openSync(..., 'wx')` before writing JSON body
  fs.writeFileSync(path.join(ledgerDir, 'consumed', 'APR-CRASH-020.claim.json'), '', 'utf8');
  res = verifyAndConsumeApproval({
    approvalRecord: crashApr,
    expectedContext: makeExpected(),
    trustedKeyRegistry,
    ledgerDir,
    nowUtc: NOW,
  });
  assert(!res.valid && res.errors.some((e) => e.includes('Replay rejected')), 'HITL 20: interrupted mid-consumption claim file blocks replay fail-closed');

  // =========================================================================
  // PART B: AUDIT LOGGER HARDENING TESTS (4.1, 4.2, 4.3)
  // =========================================================================
  const auditFile = path.join(tmpRoot, 'hardened-audit.jsonl');
  const anchorFile = path.join(tmpRoot, 'external-anchor.json');

  const rec1 = appendAuditRecord(auditFile, {
    audit_record_id: 'AUD-HRD-001',
    task_id: 'TSK-HRD-001',
    workflow_id: 'WF-001',
    agent_id: 'AGT-003',
    model_tier: 'tier-coding-balanced',
    model_id: 'custom-model-ghp_1234567890abcdefghij123456-bob@example.com',
    commit_sha: 'ca9a429',
    tools_invoked: ['fs.write.scoped'],
    standards_cited: ['STD-SEC-001'],
    result_status: 'PASS',
    summary: 'Connected postgres://admin:TopSecret99@db.local/app with sk-testsecretkey1234567890',
  });
  assert(
    !rec1.model_id.includes('ghp_1234567890abcdefghij123456') &&
      !rec1.model_id.includes('bob@example.com') &&
      rec1.model_id.includes('[REDACTED_SECRET]') &&
      rec1.model_id.includes('[REDACTED_PII]'),
    'Audit 4.1a: model_id secrets & PII redacted before persistence'
  );
  assert(
    !rec1.summary.includes('TopSecret99') && !rec1.summary.includes('sk-testsecretkey1234567890'),
    'Audit 4.1b: DB URI credentials & sk- API keys redacted in summary'
  );

  appendAuditRecord(auditFile, {
    audit_record_id: 'AUD-HRD-002',
    task_id: 'TSK-HRD-002',
    workflow_id: 'WF-007',
    agent_id: 'AGT-006',
    model_tier: 'tier-reasoning-high',
    commit_sha: 'ca9a429',
    tools_invoked: ['fs.read'],
    standards_cited: ['STD-SEC-003'],
    result_status: 'PASS',
    summary: 'Second record.',
  });
  const anchor = writeAnchorCheckpoint(auditFile, anchorFile);
  assert(
    verifyAuditChain(auditFile, { expectedCount: anchor.count, expectedHeadHash: anchor.head_hash }).valid,
    'Audit 4.2a: anchored chain verifies cleanly'
  );

  // Tail truncation test (delete trailing line 2)
  const truncatedLog = path.join(tmpRoot, 'truncated.jsonl');
  const lines = fs.readFileSync(auditFile, 'utf8').trim().split(/\r?\n/);
  fs.writeFileSync(truncatedLog, `${lines[0]}\n`, 'utf8');
  assert(
    !verifyAuditChain(truncatedLog, { expectedCount: anchor.count, expectedHeadHash: anchor.head_hash }).valid,
    'Audit 4.2b: tail truncation detected via external anchor checkpoint'
  );

  // Full log replacement from genesis test (same count=2, completely rewritten from genesis)
  const rewrittenLog = path.join(tmpRoot, 'rewritten.jsonl');
  appendAuditRecord(rewrittenLog, {
    audit_record_id: 'AUD-FAKE-001', task_id: 'TSK-HRD-001', workflow_id: 'WF-001', agent_id: 'AGT-003',
    model_tier: 'tier-coding-balanced', commit_sha: 'ca9a429', tools_invoked: ['fs.read'],
    standards_cited: ['STD-SEC-001'], result_status: 'PASS', summary: 'Rewritten 1',
  });
  appendAuditRecord(rewrittenLog, {
    audit_record_id: 'AUD-FAKE-002', task_id: 'TSK-HRD-002', workflow_id: 'WF-007', agent_id: 'AGT-006',
    model_tier: 'tier-reasoning-high', commit_sha: 'ca9a429', tools_invoked: ['fs.read'],
    standards_cited: ['STD-SEC-003'], result_status: 'PASS', summary: 'Rewritten 2',
  });
  assert(
    !verifyAuditChain(rewrittenLog, { expectedCount: anchor.count, expectedHeadHash: anchor.head_hash }).valid,
    'Audit 4.2c: complete log rewrite from genesis detected via expectedHeadHash anchor'
  );

  // Dead-PID stale lockfile recovery test
  const staleLog = path.join(tmpRoot, 'stale-lock-audit.jsonl');
  const staleLockPath = `${staleLog}.lock`;
  fs.writeFileSync(staleLockPath, JSON.stringify({ pid: 9999999, created_at_ms: Date.now() - 60000 }), 'utf8');
  const oldTime = new Date(Date.now() - 60000);
  fs.utimesSync(staleLockPath, oldTime, oldTime);
  const recoveredRec = appendAuditRecord(
    staleLog,
    {
      audit_record_id: 'AUD-REC-001', task_id: 'TSK-REC-001', workflow_id: 'WF-001', agent_id: 'AGT-003',
      model_tier: 'tier-coding-balanced', commit_sha: 'ca9a429', tools_invoked: ['fs.read'],
      standards_cited: ['STD-SEC-001'], result_status: 'PASS', summary: 'Recovered dead-PID lock',
    },
    { staleLockTtlMs: 100 }
  );
  assert(recoveredRec.audit_record_id === 'AUD-REC-001', 'Audit 4.3a: recovers stale lockfile left by dead crashed PID');

  // Live-PID lock MUST NOT be stolen!
  const liveLog = path.join(tmpRoot, 'live-lock-audit.jsonl');
  const liveLockPath = `${liveLog}.lock`;
  fs.writeFileSync(liveLockPath, JSON.stringify({ pid: process.pid, created_at_ms: Date.now() - 60000 }), 'utf8');
  fs.utimesSync(liveLockPath, oldTime, oldTime);
  let refusedSteal = false;
  try {
    appendAuditRecord(
      liveLog,
      {
        audit_record_id: 'AUD-LIVE-001', task_id: 'TSK-LIVE-001', workflow_id: 'WF-001', agent_id: 'AGT-003',
        model_tier: 'tier-coding-balanced', commit_sha: 'ca9a429', tools_invoked: ['fs.read'],
        standards_cited: ['STD-SEC-001'], result_status: 'PASS', summary: 'Should time out',
      },
      { maxWaitMs: 120, staleLockTtlMs: 10 }
    );
  } catch (err) {
    refusedSteal = err.message.includes('Timed out acquiring audit log lock');
  }
  fs.unlinkSync(liveLockPath);
  assert(refusedSteal, 'Audit 4.3b: refuses to steal lock held by a live PID');

  // =========================================================================
  // PART C: CLAUDE PRETOOLUSE WRITE-SCOPE HOOK AUTOMATED TESTS (5.3)
  // =========================================================================
  const hookWs = path.join(tmpRoot, 'hook-ws');
  fs.mkdirSync(path.join(hookWs, 'src', 'main', 'java'), { recursive: true });
  const outsideTarget = path.join(tmpRoot, 'outside-secret');
  fs.mkdirSync(outsideTarget, { recursive: true });
  fs.writeFileSync(path.join(outsideTarget, 'secret.txt'), 'TOPSECRET', 'utf8');
  let hookJunctionOk = false;
  try {
    fs.symlinkSync(outsideTarget, path.join(hookWs, 'src', 'main', 'java', 'evil-link'), 'junction');
    hookJunctionOk = true;
  } catch {
    hookJunctionOk = false;
  }

  function runHook(payloadStr, allowedPaths = 'src/main/java/**') {
    return spawnSync(process.execPath, [HOOK_PATH], {
      input: payloadStr,
      encoding: 'utf8',
      env: {
        ...process.env,
        AI_STANDARDS_WORKSPACE_ROOT: hookWs,
        AI_STANDARDS_ALLOWED_WRITE_PATHS: allowedPaths,
      },
    });
  }

  assert(runHook(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'src/main/java/App.java' } })).status === 0, 'Hook C1: allows in-scope write');
  assert(runHook(JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: 'src/app/evil.ts' } })).status === 2, 'Hook C2: blocks out-of-scope write');
  assert(runHook(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '../escape.java' } })).status === 2, 'Hook C3: blocks path traversal');
  assert(runHook(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: path.join(tmpRoot, 'abs-outside.java') } })).status === 2, 'Hook C4: blocks absolute path outside workspace');
  if (hookJunctionOk) {
    assert(runHook(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'src/main/java/evil-link/pwn.java' } })).status === 2, 'Hook C5: blocks symlink/junction escape');
  }
  for (const cred of ['.env', '.env.production', 'keys/id_rsa', 'keys/id_ed25519', '.aws/credentials', 'certs/prod.pem']) {
    assert(
      runHook(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: cred } }), '**/*').status === 2,
      `Hook C6: blocks protected credential path "${cred}" even with wildcard scope`
    );
  }
  assert(runHook(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'src/main/java/App.java' } }), '').status === 2, 'Hook C7: fails closed when allowed paths empty (read-only)');
  assert(runHook(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'README.md' } }), '').status === 0, 'Hook C8: allows non-write Read tool');
  assert(runHook(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'echo test' } }), '').status === 0, 'Hook C9: documents Bash passthrough (requires OS/container isolation, not this hook)');
  assert(runHook('{ NOT JSON').status === 2, 'Hook C10: blocks malformed JSON fail-closed');
  assert(runHook('').status === 2, 'Hook C11: blocks empty stdin fail-closed');

  // =========================================================================
  // PART D: CLEAN SANDBOXED WORKSPACE STAGER TESTS (3.2)
  // =========================================================================
  const rawRepo = path.join(tmpRoot, 'raw-repo');
  const stagedRepo = path.join(tmpRoot, 'staged-repo');
  fs.mkdirSync(path.join(rawRepo, 'src', 'main', 'java'), { recursive: true });
  fs.mkdirSync(path.join(rawRepo, '.ssh'), { recursive: true });
  fs.mkdirSync(path.join(rawRepo, '.aws'), { recursive: true });
  fs.writeFileSync(path.join(rawRepo, 'src', 'main', 'java', 'App.java'), 'class App {}', 'utf8');
  fs.writeFileSync(path.join(rawRepo, '.env'), 'DB_PASSWORD=real-secret', 'utf8');
  fs.writeFileSync(path.join(rawRepo, '.env.local'), 'API_KEY=local-secret', 'utf8');
  fs.writeFileSync(path.join(rawRepo, '.env.production'), 'PROD_KEY=prod-secret', 'utf8');
  fs.writeFileSync(path.join(rawRepo, '.ssh', 'id_rsa'), 'PRIVATE KEY', 'utf8');
  fs.writeFileSync(path.join(rawRepo, '.aws', 'credentials'), 'aws_secret_access_key=xxx', 'utf8');
  fs.writeFileSync(path.join(rawRepo, 'server.pem'), 'PEM', 'utf8');
  fs.writeFileSync(path.join(rawRepo, 'application-prod.yml'), 'password: secret', 'utf8');
  try {
    fs.symlinkSync(outsideTarget, path.join(rawRepo, 'src', 'linked-secret'), 'junction');
  } catch {
    // ignore if unavailable
  }

  const stageStats = stageCleanWorkspace({ sourceDir: rawRepo, destDir: stagedRepo });
  assert(fs.existsSync(path.join(stagedRepo, 'src', 'main', 'java', 'App.java')), 'Stager D1: preserves normal project source files');
  assert(!fs.existsSync(path.join(stagedRepo, '.env')), 'Stager D2: excludes .env');
  assert(!fs.existsSync(path.join(stagedRepo, '.env.local')), 'Stager D3: excludes .env.local');
  assert(!fs.existsSync(path.join(stagedRepo, '.env.production')), 'Stager D4: excludes .env.production');
  assert(!fs.existsSync(path.join(stagedRepo, '.ssh')), 'Stager D5: excludes .ssh directory');
  assert(!fs.existsSync(path.join(stagedRepo, '.aws')), 'Stager D6: excludes .aws directory');
  assert(!fs.existsSync(path.join(stagedRepo, 'server.pem')), 'Stager D7: excludes *.pem private key');
  assert(!fs.existsSync(path.join(stagedRepo, 'application-prod.yml')), 'Stager D8: excludes application-prod.yml');
  assert(!fs.existsSync(path.join(stagedRepo, 'src', 'linked-secret')), 'Stager D9: skips symlinks to outside secrets');
  assert(stageStats.excluded_secrets.length >= 5 && stageStats.excluded_dirs.length >= 2, 'Stager D10: reports excluded secrets and dirs accurately');

  console.log(`Phase 5 Security Remediation Regression Suite: ${passed} assertions passed, ${failures.length} failed.`);
  if (failures.length > 0) {
    console.error('\nFAILURES:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
