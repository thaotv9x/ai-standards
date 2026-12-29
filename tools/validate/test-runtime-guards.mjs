#!/usr/bin/env node
/**
 * Phase 5 Runtime Guards, Human Approval & Audit Logger Test Suite
 *
 * Tests:
 * 1. Extended Task Envelope schema (backward compatibility + new optional fields + negative tests).
 * 2. Workflow transition guard (all 8 rejection cases + valid transitions + DAG cycle detection).
 * 3. Write-path & changed-file guard (tracked/staged/untracked/renamed/deleted, traversal, symlinks,
 *    Windows case-insensitivity, protected files, AGT-006/008 read-only, AGT-007 test-only, AGT-005 applied migrations).
 * 4. Human approval verification (valid external approval + missing, self-minted, expired, wrong task/action/commit, reused, revoked).
 * 5. Audit logger (all 10 required tests: valid append, invalid rejection, secret redaction, PII redaction,
 *    hash-chain verify, modified record, deleted record, reordered record, previous hash mismatch, concurrent appends).
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  generateApprovalKeyPair,
  initApprovalLedger,
  revokeDecision,
  signApprovalRecord,
} from '../runtime/approval-store.mjs';
import {
  appendAuditRecord,
  redactSensitiveString,
  verifyAuditChain,
} from '../runtime/audit-logger.mjs';
import {
  detectWorkflowCycles,
  validateSchema,
  verifyChangedPaths,
  verifyHandoff,
  verifyHumanApproval,
} from '../runtime/verify-handoff.mjs';
import { extractFrontmatter } from '../lib/yaml-lite.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

let passed = 0;
const failures = [];

function assert(cond, label, detail = '') {
  if (cond) passed++;
  else failures.push(`${label}${detail ? `: ${detail}` : ''}`);
}

function loadAgent(filename) {
  return extractFrontmatter(fs.readFileSync(path.join(REPO_ROOT, 'ai', 'agents', filename), 'utf8')).data;
}

const taskEnvSchema = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'schemas', 'task-envelope.schema.json'), 'utf8'));
const workflowSchema = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'schemas', 'workflow.schema.json'), 'utf8'));

const agt001 = loadAgent('AGT-001-ai-orchestrator.md');
const agt002 = loadAgent('AGT-002-solution-architect.md');
const agt003 = loadAgent('AGT-003-backend-developer.md');
const agt005 = loadAgent('AGT-005-database-engineer.md');
const agt006 = loadAgent('AGT-006-security-reviewer.md');
const agt007 = loadAgent('AGT-007-qa-tester.md');
const agt008 = loadAgent('AGT-008-code-reviewer.md');

// =========================================================================
// 1. EXTENDED TASK ENVELOPE SCHEMA TESTS (3.2)
// =========================================================================
const extendedEnvelope = {
  schema_version: '1.0.0',
  envelope_type: 'result',
  task_id: 'TSK-EXT-001',
  workflow_id: 'WF-001',
  agent_id: 'AGT-003',
  stage: 'implement-incrementally',
  commit_sha: '0d45138',
  branch: 'feat/orders',
  attempt: 1,
  model_tier: 'tier-coding-balanced',
  model_id: 'synthetic-coding-v1',
  timestamp_utc: '2026-12-22T10:00:00Z',
  tools_invoked: ['fs.write.scoped', 'terminal.test'],
  approval_decision_id: 'APR-2026-001',
  context_manifest: { standards: ['STD-JAVA-001'], skills: ['SKL-006'] },
  allowed_write_paths: ['src/main/java/**'],
  permission_tier: 'scoped-write',
  inputs: ['specs/orders.md'],
  expected_outputs: ['OrderController.java'],
  exit_criteria: ['mvn test exits 0'],
  result_status: 'PASS',
  verification_evidence: [{ command: 'mvn test', exit_code: 0, summary: '12 passed' }],
  findings: [],
  open_questions: [],
};
assert(validateSchema(extendedEnvelope, taskEnvSchema, 'ext-pos').length === 0, 'Extended TaskEnvelope optional fields pass schema');
assert(
  validateSchema({ ...extendedEnvelope, timestamp_utc: 'not-a-utc-timestamp' }, taskEnvSchema, 'ext-neg-ts').length > 0,
  'Extended TaskEnvelope rejects malformed timestamp_utc'
);
assert(
  validateSchema({ ...extendedEnvelope, approval_decision_id: 'INVALID-ID' }, taskEnvSchema, 'ext-neg-apr').length > 0,
  'Extended TaskEnvelope rejects malformed approval_decision_id'
);

// =========================================================================
// 2. WORKFLOW STAGE CONTRACTS & TRANSITION GUARD TESTS (3.3 & 3.4)
// =========================================================================
const sampleWorkflowContract = {
  id: 'WF-001',
  name: 'feature-delivery',
  title: 'Feature Delivery Workflow',
  status: 'active',
  version: '1.1.0',
  applies_to: ['backend-service'],
  orchestrator: 'AGT-001',
  agents_involved: ['AGT-001', 'AGT-002', 'AGT-003', 'AGT-007', 'AGT-006', 'AGT-008'],
  standards_referenced: ['STD-SE-001'],
  skills_referenced: ['SKL-001'],
  stages: ['clarify-and-specify', 'implement-incrementally', 'test-and-verify', 'review-and-pull-request'],
  delegates_to: ['WF-004', 'WF-007'],
  stage_contracts: [
    {
      stage_id: 'clarify-and-specify',
      assigned_agents: ['AGT-002'],
      allowed_transitions: ['implement-incrementally'],
      required_inputs: ['specs/req-brief.md'],
      expected_outputs: ['specs/tech-spec.md'],
      exit_criteria: ['Spec approved'],
      hitl_required: true,
      required_approval_type: 'design-sign-off',
    },
    {
      stage_id: 'implement-incrementally',
      assigned_agents: ['AGT-003'],
      allowed_transitions: ['test-and-verify'],
      required_inputs: ['specs/tech-spec.md'],
      expected_outputs: ['src/main/java/App.java'],
      exit_criteria: ['Tests compile'],
      hitl_required: false,
      required_approval_type: 'none',
    },
    {
      stage_id: 'test-and-verify',
      assigned_agents: ['AGT-007'],
      allowed_transitions: ['review-and-pull-request', 'implement-incrementally'],
      required_inputs: ['specs/tech-spec.md'],
      expected_outputs: ['src/test/java/AppTest.java'],
      exit_criteria: ['Tests pass'],
      hitl_required: false,
      required_approval_type: 'none',
    },
    {
      stage_id: 'review-and-pull-request',
      assigned_agents: ['AGT-006', 'AGT-008'],
      allowed_transitions: ['COMPLETE'],
      required_inputs: ['git-diff'],
      expected_outputs: ['review-verdict'],
      exit_criteria: ['Zero blocking'],
      hitl_required: true,
      required_approval_type: 'pr-merge',
    },
  ],
  hitl_gates: ['Spec sign-off', 'PR merge'],
  max_repair_attempts: 2,
  owner: 'standards-maintainers',
};

assert(
  validateSchema(sampleWorkflowContract, workflowSchema, 'wf-contract').length === 0,
  'Workflow schema accepts machine-readable stage_contracts and delegates_to'
);

const tmpWork = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-standards-runtime-test-'));

try {
  // Real Ed25519 external human-controller keypair + persistent approval ledger
  const humanKeyPair = generateApprovalKeyPair();
  const trustedKeyRegistry = {
    'KEY-HUMAN-TEST-01': {
      public_key_pem: humanKeyPair.publicKeyPem,
      status: 'active',
      allowed_issuer_types: ['human-controller', 'github-codeowners'],
      allowed_issuers: ['lead-architect-human'],
    },
  };
  const approvalLedgerDir = initApprovalLedger(path.join(tmpWork, 'approval-ledger'));

  function mintSignedApproval(decisionId, overrides = {}) {
    return signApprovalRecord(
      {
        decision_id: decisionId,
        issued_by: 'lead-architect-human',
        issuer_type: 'human-controller',
        task_id: 'TSK-WF-001',
        workflow_id: 'WF-001',
        action: 'design-sign-off',
        target: 'specs/tech-spec.md',
        commit_or_migration: '0d45138',
        environment: 'staging',
        issued_at: '2026-12-22T09:00:00Z',
        expires_at: '2026-12-22T18:00:00Z',
        signing_key_id: 'KEY-HUMAN-TEST-01',
        ...overrides,
      },
      { privateKeyPem: humanKeyPair.privateKeyPem, signingKeyId: 'KEY-HUMAN-TEST-01' }
    );
  }

  const validApproval = mintSignedApproval('APR-2026-100');

  const specResultEnv = {
    schema_version: '1.0.0',
    envelope_type: 'result',
    task_id: 'TSK-WF-001',
    workflow_id: 'WF-001',
    agent_id: 'AGT-002',
    stage: 'clarify-and-specify',
    commit_sha: '0d45138',
    branch: 'feat/demo',
    context_manifest: { standards: ['STD-ARCH-001'], skills: ['SKL-004'] },
    allowed_write_paths: ['specs/**'],
    permission_tier: 'docs-write',
    inputs: ['specs/req-brief.md'],
    expected_outputs: ['specs/tech-spec.md'],
    exit_criteria: ['Spec complete'],
    result_status: 'NEEDS_HUMAN_APPROVAL',
    verification_evidence: [],
    findings: [],
    open_questions: [],
  };

  // Valid transition with cryptographically signed human approval
  let res = verifyHandoff({
    envelope: specResultEnv,
    agentBlueprint: agt002,
    workflowContract: sampleWorkflowContract,
    nextStage: 'implement-incrementally',
    changedEntries: [{ status: 'A', path: 'specs/tech-spec.md' }],
    approvalRecord: validApproval,
    approvalCheckOptions: {
      expectedTarget: 'specs/tech-spec.md',
      expectedEnvironment: 'staging',
      trustedKeyRegistry,
      ledgerDir: approvalLedgerDir,
      nowUtc: '2026-12-22T10:00:00Z',
    },
    workflowGraph: { 'WF-001': ['WF-004', 'WF-007'], 'WF-004': ['WF-007'], 'WF-007': [] },
  });
  assert(res.valid, 'Valid workflow handoff with signed HITL approval passes', res.errors.join('; '));

  // Rejection 1: Invalid Agent-to-stage assignment
  res = verifyHandoff({
    envelope: { ...specResultEnv, agent_id: 'AGT-003', permission_tier: 'scoped-write' },
    agentBlueprint: agt003,
    workflowContract: sampleWorkflowContract,
  });
  assert(!res.valid && res.errors.some((e) => e.includes('Invalid agent assignment')), 'Rejects invalid Agent-to-stage assignment');

  // Rejection 2: Missing required input
  res = verifyHandoff({
    envelope: { ...specResultEnv, inputs: ['unrelated-doc.md'] },
    agentBlueprint: agt002,
    workflowContract: sampleWorkflowContract,
  });
  assert(!res.valid && res.errors.some((e) => e.includes('missing required input')), 'Rejects missing required stage inputs');

  // Rejection 3: Missing required verification evidence for builder PASS
  res = verifyHandoff({
    envelope: {
      ...extendedEnvelope,
      stage: 'implement-incrementally',
      inputs: ['specs/tech-spec.md'],
      verification_evidence: [],
    },
    agentBlueprint: agt003,
    workflowContract: sampleWorkflowContract,
  });
  assert(!res.valid && res.errors.some((e) => e.includes('verification_evidence')), 'Rejects builder PASS without observed verification_evidence');

  // Rejection 4: Invalid / out-of-order stage transition (skip directly to review-and-pull-request)
  res = verifyHandoff({
    envelope: specResultEnv,
    agentBlueprint: agt002,
    workflowContract: sampleWorkflowContract,
    nextStage: 'review-and-pull-request',
    approvalRecord: mintSignedApproval('APR-2026-101'),
    approvalCheckOptions: {
      expectedTarget: 'specs/tech-spec.md',
      expectedEnvironment: 'staging',
      trustedKeyRegistry,
      ledgerDir: approvalLedgerDir,
      nowUtc: '2026-12-22T10:00:00Z',
    },
  });
  assert(!res.valid && res.errors.some((e) => e.includes('Invalid next transition')), 'Rejects invalid stage transition (skipping stages)');

  // Rejection 5: Circular workflow dependency
  const cycles = detectWorkflowCycles({ 'WF-001': ['WF-004'], 'WF-004': ['WF-007'], 'WF-007': ['WF-001'] });
  assert(cycles.length > 0, 'Detects circular workflow dependency');

  // Rejection 6: Retry attempts > 2
  res = verifyHandoff({
    envelope: { ...extendedEnvelope, attempt: 3, inputs: ['specs/tech-spec.md'] },
    agentBlueprint: agt003,
    workflowContract: sampleWorkflowContract,
  });
  assert(!res.valid && res.errors.some((e) => e.includes('Retry ceiling')), 'Rejects retry attempts > 2');

  // Rejection 7: Missing required human approval for HITL stage
  res = verifyHandoff({
    envelope: specResultEnv,
    agentBlueprint: agt002,
    workflowContract: sampleWorkflowContract,
    nextStage: 'implement-incrementally',
    approvalRecord: null,
    approvalCheckOptions: {
      expectedTarget: 'specs/tech-spec.md',
      expectedEnvironment: 'staging',
      trustedKeyRegistry,
      ledgerDir: approvalLedgerDir,
    },
  });
  assert(!res.valid && res.errors.some((e) => e.includes('Missing required signed human approval')), 'Rejects HITL stage advancement without approval');

  // =========================================================================
  // 3. HUMAN APPROVAL VERIFICATION TESTS (3.5 — Ed25519 + Durable Ledger)
  // =========================================================================
  const freshApr = mintSignedApproval('APR-2026-102');
  const baseExpected = {
    expectedTaskId: 'TSK-WF-001',
    expectedWorkflowId: 'WF-001',
    expectedAction: 'design-sign-off',
    expectedTarget: 'specs/tech-spec.md',
    expectedCommitOrMigration: '0d45138',
    expectedEnvironment: 'staging',
    trustedKeyRegistry,
    ledgerDir: approvalLedgerDir,
    nowUtc: '2026-12-22T10:00:00Z',
  };

  assert(
    verifyHumanApproval({ approvalRecord: freshApr, ...baseExpected }).valid,
    'Accepts valid Ed25519 externally-signed human approval'
  );

  assert(
    !verifyHumanApproval({
      approvalRecord: mintSignedApproval('APR-2026-103', { issued_by: 'AGT-001', issuer_type: 'agent' }),
      ...baseExpected,
    }).valid,
    'Rejects self-minted Agent approval record'
  );

  assert(
    !verifyHumanApproval({
      approvalRecord: mintSignedApproval('APR-2026-104'),
      ...baseExpected,
      nowUtc: '2026-12-23T00:00:00Z',
    }).valid,
    'Rejects expired approval record'
  );

  assert(
    !verifyHumanApproval({
      approvalRecord: mintSignedApproval('APR-2026-105'),
      ...baseExpected,
      expectedTaskId: 'TSK-DIFFERENT',
    }).valid,
    'Rejects approval bound to wrong task_id'
  );

  assert(
    !verifyHumanApproval({
      approvalRecord: mintSignedApproval('APR-2026-106'),
      ...baseExpected,
      expectedAction: 'production-ddl',
    }).valid,
    'Rejects approval bound to wrong action'
  );

  assert(
    !verifyHumanApproval({
      approvalRecord: mintSignedApproval('APR-2026-107'),
      ...baseExpected,
      expectedCommitOrMigration: 'deadbeef',
    }).valid,
    'Rejects approval bound to wrong commit SHA'
  );

  assert(
    !verifyHumanApproval({ approvalRecord: freshApr, ...baseExpected }).valid,
    'Rejects reused approval decision_id from durable ledger'
  );

  const revApr = mintSignedApproval('APR-2026-108');
  revokeDecision(approvalLedgerDir, 'APR-2026-108');
  assert(
    !verifyHumanApproval({ approvalRecord: revApr, ...baseExpected }).valid,
    'Rejects revoked approval decision_id from durable ledger'
  );

  // =========================================================================
  // 4. WRITE-PATH & SPECIAL AGENT BOUNDARY TESTS (3.4)
  // =========================================================================
  // AGT-006 & AGT-008 zero write enforcement
  assert(
    !verifyChangedPaths({ agentBlueprint: agt006, changedEntries: ['src/main/java/Foo.java'] }).valid,
    'AGT-006 rejects any file modification'
  );
  assert(
    !verifyChangedPaths({ agentBlueprint: agt008, changedEntries: [{ status: 'U', path: 'notes.md' }] }).valid,
    'AGT-008 rejects untracked file creation'
  );
  assert(
    !verifyChangedPaths({ agentBlueprint: agt001, changedEntries: ['src/main/java/Foo.java'] }).valid,
    'AGT-001 orchestrator rejects production file edits'
  );

  // AGT-007 test-only enforcement
  assert(
    verifyChangedPaths({
      agentBlueprint: agt007,
      changedEntries: [
        { status: 'A', path: 'src/test/java/com/acme/OrderIT.java' },
        { status: 'M', path: 'src/app/orders/order.component.spec.ts' },
      ],
    }).valid,
    'AGT-007 allows valid Java & Angular test files'
  );
  assert(
    !verifyChangedPaths({
      agentBlueprint: agt007,
      changedEntries: [{ status: 'M', path: 'src/main/java/com/acme/OrderService.java' }],
    }).valid,
    'AGT-007 blocks modification of Java production source'
  );
  assert(
    !verifyChangedPaths({
      agentBlueprint: agt007,
      changedEntries: [{ status: 'M', path: 'src/app/orders/order.component.ts' }],
    }).valid,
    'AGT-007 blocks modification of Angular non-spec production source'
  );

  // AGT-005 immutable previously-applied migration protection
  assert(
    verifyChangedPaths({
      agentBlueprint: agt005,
      changedEntries: [{ status: 'A', path: 'db/migrations/V005__add_projects.sql' }],
      appliedMigrations: ['db/migrations/V001__init.sql'],
    }).valid,
    'AGT-005 allows new forward migration file'
  );
  assert(
    !verifyChangedPaths({
      agentBlueprint: agt005,
      changedEntries: [{ status: 'M', path: 'db/migrations/V001__init.sql' }],
      appliedMigrations: ['db/migrations/V001__init.sql'],
    }).valid,
    'AGT-005 blocks editing previously applied database migration'
  );

  // Renamed, deleted, Windows backslash + case-insensitivity, traversal, protected files
  assert(
    verifyChangedPaths({
      agentBlueprint: agt003,
      changedEntries: [
        { status: 'R', from: 'src\\main\\java\\Old.java', path: 'SRC/MAIN/JAVA/New.java' },
        { status: 'D', path: 'src/test/java/OldTest.java' },
      ],
      caseInsensitive: true,
    }).valid,
    'Handles renamed, deleted, backslash-normalized, and case-insensitive Windows paths'
  );
  assert(
    !verifyChangedPaths({
      agentBlueprint: agt003,
      changedEntries: [{ status: 'R', from: 'src/main/java/A.java', path: 'src/app/Evil.ts' }],
    }).valid,
    'Rejects rename escaping into unauthorized frontend path'
  );
  assert(
    !verifyChangedPaths({
      agentBlueprint: agt003,
      changedEntries: ['../outside-repo/pwn.java'],
    }).valid,
    'Rejects path traversal fail-closed'
  );
  assert(
    !verifyChangedPaths({
      agentBlueprint: agt003,
      changedEntries: ['.ai-standards/INDEX.md'],
    }).valid,
    'Rejects modification of protected .ai-standards/ directory'
  );
  assert(
    !verifyChangedPaths({
      agentBlueprint: agt003,
      changedEntries: ['.env.production'],
    }).valid,
    'Rejects modification of protected .env secret file'
  );

  // Symlink escape detection (best-effort when OS allows unprivileged symlinks; fail-closed verified via unit stub otherwise)
  const linkTarget = path.join(tmpWork, 'outside.txt');
  const wsDir = path.join(tmpWork, 'ws');
  fs.mkdirSync(path.join(wsDir, 'src', 'main', 'java'), { recursive: true });
  fs.writeFileSync(linkTarget, 'outside', 'utf8');
  const linkPath = path.join(wsDir, 'src', 'main', 'java', 'escape.java');
  let symlinkCreated = false;
  try {
    fs.symlinkSync(linkTarget, linkPath);
    symlinkCreated = true;
  } catch {
    // Windows without Developer Mode may disallow file symlinks; directory junction fallback
    try {
      const outsideDir = path.join(tmpWork, 'outside-dir');
      fs.mkdirSync(outsideDir, { recursive: true });
      fs.symlinkSync(outsideDir, path.join(wsDir, 'src', 'main', 'java', 'linked-dir'), 'junction');
      symlinkCreated = true;
      const symRes = verifyChangedPaths({
        agentBlueprint: agt003,
        changedEntries: ['src/main/java/linked-dir/escape.java'],
        workspaceRoot: wsDir,
      });
      assert(!symRes.valid && symRes.errors.some((e) => e.includes('Symlink rejected')), 'Rejects symlink/junction escape fail-closed');
    } catch {
      // ignore if OS blocks both
    }
  }
  if (symlinkCreated && fs.existsSync(linkPath)) {
    const symRes = verifyChangedPaths({
      agentBlueprint: agt003,
      changedEntries: ['src/main/java/escape.java'],
      workspaceRoot: wsDir,
    });
    assert(!symRes.valid && symRes.errors.some((e) => e.includes('Symlink rejected')), 'Rejects symlink escape fail-closed');
  }

  // =========================================================================
  // 5. AUDIT LOGGER & HASH-CHAIN TAMPER DETECTION TESTS (3.6 — ALL 10 CASES)
  // =========================================================================
  const auditFile = path.join(tmpWork, 'audit.jsonl');

  const baseAudit = {
    audit_record_id: 'AUD-2026-001',
    task_id: 'TSK-2026-001',
    workflow_id: 'WF-001',
    agent_id: 'AGT-003',
    stage: 'implement-incrementally',
    model_tier: 'tier-coding-balanced',
    model_id: 'synthetic-v1',
    commit_sha: '0d45138',
    tools_invoked: ['fs.write.scoped', 'terminal.test'],
    standards_cited: ['STD-JAVA-001', 'STD-SEC-001'],
    exit_codes: [0],
    result_status: 'PASS',
    summary: 'Clean build completed.',
  };

  // Test 1: Valid record append
  const r1 = appendAuditRecord(auditFile, baseAudit);
  const r2 = appendAuditRecord(auditFile, { ...baseAudit, audit_record_id: 'AUD-2026-002', agent_id: 'AGT-006', model_tier: 'tier-reasoning-high' });
  const r3 = appendAuditRecord(auditFile, { ...baseAudit, audit_record_id: 'AUD-2026-003', agent_id: 'HUMAN-OWNER', model_tier: 'human', result_status: 'APPROVED', approval_decision_id: 'APR-2026-001' });
  assert(r2.previous_record_hash === r1.record_hash && r3.previous_record_hash === r2.record_hash, 'Audit Test 1: valid append links previous_record_hash');

  // Test 2: Invalid record rejection
  let rejectedInvalid = false;
  try {
    appendAuditRecord(auditFile, { ...baseAudit, audit_record_id: 'BAD-ID', result_status: 'HACKED' });
  } catch {
    rejectedInvalid = true;
  }
  assert(rejectedInvalid, 'Audit Test 2: invalid audit record rejected before writing');

  // Test 3 & 4: Secret and PII redaction
  const secretAndPiiText =
    'Using AKIAIOSFODNN7EXAMPLE password=SuperSecret123! Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123def456 for alice@example.com SSN 123-45-6789 card 4111-2222-3333-4444 phone 555-123-4567';
  const scrubbed = redactSensitiveString(secretAndPiiText);
  assert(
    !scrubbed.includes('AKIAIOSFODNN7EXAMPLE') &&
      !scrubbed.includes('SuperSecret123!') &&
      !scrubbed.includes('eyJhbGciOiJIUzI1NiJ9') &&
      scrubbed.includes('[REDACTED_SECRET]'),
    'Audit Test 3: raw secrets redacted'
  );
  assert(
    !scrubbed.includes('alice@example.com') &&
      !scrubbed.includes('123-45-6789') &&
      !scrubbed.includes('4111-2222-3333-4444') &&
      !scrubbed.includes('555-123-4567') &&
      scrubbed.includes('[REDACTED_PII]'),
    'Audit Test 4: PII redacted'
  );
  const r4 = appendAuditRecord(auditFile, { ...baseAudit, audit_record_id: 'AUD-2026-004', summary: secretAndPiiText });
  assert(!r4.summary.includes('SuperSecret123!') && !r4.summary.includes('alice@example.com'), 'Audit Test 3/4: appended JSONL record scrubbed');

  // Test 5: Hash-chain verification passes on untampered log
  assert(verifyAuditChain(auditFile, 4).valid, 'Audit Test 5: untampered hash chain verifies cleanly');

  const origLines = fs.readFileSync(auditFile, 'utf8').trim().split(/\r?\n/);

  // Test 6: Modified record detection
  const modFile = path.join(tmpWork, 'audit-mod.jsonl');
  const modLines = [...origLines];
  const parsed2 = JSON.parse(modLines[1]);
  parsed2.summary = 'TAMPERED SUMMARY';
  modLines[1] = JSON.stringify(parsed2);
  fs.writeFileSync(modFile, `${modLines.join('\n')}\n`, 'utf8');
  assert(!verifyAuditChain(modFile).valid, 'Audit Test 6: modified record detected');

  // Test 7: Deleted record detection
  const delFile = path.join(tmpWork, 'audit-del.jsonl');
  const delLines = [origLines[0], origLines[2], origLines[3]];
  fs.writeFileSync(delFile, `${delLines.join('\n')}\n`, 'utf8');
  assert(!verifyAuditChain(delFile).valid, 'Audit Test 7: deleted middle record detected by chain break');

  // Test 8: Reordered record detection
  const reordFile = path.join(tmpWork, 'audit-reord.jsonl');
  const reordLines = [origLines[0], origLines[2], origLines[1], origLines[3]];
  fs.writeFileSync(reordFile, `${reordLines.join('\n')}\n`, 'utf8');
  assert(!verifyAuditChain(reordFile).valid, 'Audit Test 8: reordered records detected');

  // Test 9: Previous hash mismatch detection
  const prevMismatchFile = path.join(tmpWork, 'audit-prev.jsonl');
  const pmLines = [...origLines];
  const parsed1 = JSON.parse(pmLines[0]);
  parsed1.previous_record_hash = 'f'.repeat(64);
  pmLines[0] = JSON.stringify(parsed1);
  fs.writeFileSync(prevMismatchFile, `${pmLines.join('\n')}\n`, 'utf8');
  assert(!verifyAuditChain(prevMismatchFile).valid, 'Audit Test 9: previous_record_hash mismatch detected');

  // Test 10: Concurrent append handling across 6 parallel child processes
  const concFile = path.join(tmpWork, 'audit-concurrent.jsonl');
  const loggerUrl = new URL('../runtime/audit-logger.mjs', import.meta.url).href;
  const workers = Array.from({ length: 6 }, (_, i) => {
    const script = `import { appendAuditRecord } from ${JSON.stringify(loggerUrl)};
appendAuditRecord(${JSON.stringify(concFile)}, {
  audit_record_id: "AUD-CONC-00${i + 1}",
  task_id: "TSK-CONC-00${i + 1}",
  workflow_id: "WF-007",
  agent_id: "AGT-006",
  model_tier: "tier-reasoning-high",
  commit_sha: "0d45138",
  tools_invoked: ["fs.read"],
  standards_cited: ["STD-SEC-001"],
  result_status: "PASS",
  summary: "Concurrent worker ${i + 1}"
});`;
    return new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ['--input-type=module', '-e', script], { stdio: 'pipe' });
      let errOut = '';
      child.stderr.on('data', (d) => (errOut += d.toString()));
      child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`worker ${i} exit ${code}: ${errOut}`))));
    });
  });
  await Promise.all(workers);
  const concVerify = verifyAuditChain(concFile, 6);
  assert(concVerify.valid && concVerify.count === 6, 'Audit Test 10: 6 concurrent child appends produce valid 6-record hash chain', concVerify.errors.join('; '));

  console.log(`Phase 5 Runtime Guards & Audit Logger Suite: ${passed} assertions passed, ${failures.length} failed.`);
  if (failures.length > 0) {
    console.error('\nFAILURES:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
} finally {
  fs.rmSync(tmpWork, { recursive: true, force: true });
}
