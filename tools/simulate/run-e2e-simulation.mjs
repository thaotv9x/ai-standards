#!/usr/bin/env node
/**
 * AI-Standards Deterministic Offline End-to-End (E2E) Multi-Agent Simulator
 *
 * EXECUTION MODE: DETERMINISTIC OFFLINE SIMULATION (mock tools & synthetic project data;
 * NOT live multi-model LLM execution and ZERO production system connections).
 *
 * Simulates the complete 12-step "New Project Management API Feature" workflow
 * (`WF-006` -> `WF-003` -> `WF-001`/`WF-004` -> `WF-007`) with hash-chained audit logging,
 * plus 10 adversarial negative tests verifying runtime guards fail closed.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractFrontmatter } from '../lib/yaml-lite.mjs';
import {
  generateApprovalKeyPair,
  initApprovalLedger,
  signApprovalRecord,
} from '../runtime/approval-store.mjs';
import { appendAuditRecord, verifyAuditChain } from '../runtime/audit-logger.mjs';
import {
  detectWorkflowCycles,
  verifyChangedPaths,
  verifyHandoff,
} from '../runtime/verify-handoff.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

function loadAgent(file) {
  return extractFrontmatter(fs.readFileSync(path.join(REPO_ROOT, 'ai', 'agents', file), 'utf8')).data;
}

const agents = {
  'AGT-001': loadAgent('AGT-001-ai-orchestrator.md'),
  'AGT-002': loadAgent('AGT-002-solution-architect.md'),
  'AGT-003': loadAgent('AGT-003-backend-developer.md'),
  'AGT-004': loadAgent('AGT-004-frontend-developer.md'),
  'AGT-005': loadAgent('AGT-005-database-engineer.md'),
  'AGT-006': loadAgent('AGT-006-security-reviewer.md'),
  'AGT-007': loadAgent('AGT-007-qa-tester.md'),
  'AGT-008': loadAgent('AGT-008-code-reviewer.md'),
};

const wfContractPM = {
  id: 'WF-001',
  stages: [
    'requirement-intake',
    'task-planning',
    'architecture-design',
    'database-migration-plan',
    'backend-build',
    'frontend-build',
    'qa-verification',
    'parallel-review',
  ],
  stage_contracts: [
    {
      stage_id: 'requirement-intake',
      assigned_agents: ['AGT-002'],
      allowed_transitions: ['task-planning'],
      required_inputs: ['ticket:PM-101'],
      expected_outputs: ['specs/pm-req-brief.md'],
      exit_criteria: ['Scope & PII classified'],
      hitl_required: false,
      required_approval_type: 'none',
    },
    {
      stage_id: 'task-planning',
      assigned_agents: ['AGT-001'],
      allowed_transitions: ['architecture-design'],
      required_inputs: ['specs/pm-req-brief.md'],
      expected_outputs: ['task-plan'],
      exit_criteria: ['Disjoint scopes planned'],
      hitl_required: false,
      required_approval_type: 'none',
    },
    {
      stage_id: 'architecture-design',
      assigned_agents: ['AGT-002'],
      allowed_transitions: ['database-migration-plan', 'backend-build', 'frontend-build'],
      required_inputs: ['specs/pm-req-brief.md'],
      expected_outputs: ['specs/pm-tech-spec.md', 'openapi/projects-v1.yaml', 'adr/ADR-0012-projects.md'],
      exit_criteria: ['Proposed ADR & OpenAPI contract ready'],
      hitl_required: true,
      required_approval_type: 'design-sign-off',
    },
    {
      stage_id: 'database-migration-plan',
      assigned_agents: ['AGT-005'],
      allowed_transitions: ['qa-verification'],
      required_inputs: ['specs/pm-tech-spec.md'],
      expected_outputs: ['db/migrations/V005__create_projects.sql'],
      exit_criteria: ['Ephemeral PG dry-run passes'],
      hitl_required: true,
      required_approval_type: 'production-ddl',
    },
    {
      stage_id: 'backend-build',
      assigned_agents: ['AGT-003'],
      allowed_transitions: ['qa-verification'],
      required_inputs: ['openapi/projects-v1.yaml'],
      expected_outputs: ['src/main/java/com/acme/project/ProjectController.java'],
      exit_criteria: ['mvn test & checkstyle pass'],
      hitl_required: false,
      required_approval_type: 'none',
    },
    {
      stage_id: 'frontend-build',
      assigned_agents: ['AGT-004'],
      allowed_transitions: ['qa-verification'],
      required_inputs: ['openapi/projects-v1.yaml'],
      expected_outputs: ['src/app/projects/project-list.component.ts'],
      exit_criteria: ['tsc, eslint, ng test pass'],
      hitl_required: false,
      required_approval_type: 'none',
    },
    {
      stage_id: 'qa-verification',
      assigned_agents: ['AGT-007'],
      allowed_transitions: ['parallel-review'],
      required_inputs: ['specs/pm-req-brief.md'],
      expected_outputs: ['src/test/java/com/acme/project/ProjectApiIT.java'],
      exit_criteria: ['Integration & auth-denial tests pass'],
      hitl_required: false,
      required_approval_type: 'none',
    },
    {
      stage_id: 'parallel-review',
      assigned_agents: ['AGT-006', 'AGT-008'],
      allowed_transitions: ['COMPLETE'],
      required_inputs: ['git-diff:0d45138..a1b2c3d'],
      expected_outputs: ['review-verdict'],
      exit_criteria: ['Zero blocking code or security findings'],
      hitl_required: true,
      required_approval_type: 'pr-merge',
    },
  ],
};

const VALID_DAG = {
  'WF-006': ['WF-003', 'WF-001'],
  'WF-003': ['WF-001'],
  'WF-001': ['WF-004', 'WF-007'],
  'WF-002': ['WF-007'],
  'WF-004': ['WF-007'],
  'WF-005': [],
  'WF-007': [],
};

function findWritePathOverlaps(groups) {
  const seen = new Map();
  const overlaps = [];
  for (const [owner, paths] of Object.entries(groups)) {
    for (const p of paths) {
      const rootPrefix = p.split('/').slice(0, 2).join('/').toLowerCase();
      if (seen.has(rootPrefix) && seen.get(rootPrefix) !== owner) {
        overlaps.push(`${rootPrefix} shared by ${seen.get(rootPrefix)} & ${owner}`);
      }
      seen.set(rootPrefix, owner);
    }
  }
  return overlaps;
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-standards-e2e-'));
const auditLogPath = path.join(tmpDir, 'e2e-audit.jsonl');

const positiveResults = [];
const negativeResults = [];
let auditCounter = 0;

function logAudit(entry) {
  auditCounter++;
  return appendAuditRecord(auditLogPath, {
    audit_record_id: `AUD-E2E-${String(auditCounter).padStart(3, '0')}`,
    ...entry,
  });
}

try {
  const BASE_SHA = '0d45138';
  const IMPL_SHA = 'a1b2c3d';
  const NOW = '2026-12-22T11:00:00Z';

  // External Human Controller Ed25519 Keypair + Durable Ledger (private key kept outside Agent scope)
  const controllerKey = generateApprovalKeyPair();
  const trustedKeyRegistry = {
    'KEY-HUMAN-E2E-01': {
      public_key_pem: controllerKey.publicKeyPem,
      status: 'active',
      allowed_issuer_types: ['human-controller', 'github-codeowners'],
      allowed_issuers: ['human-principal-architect', 'human-dba-owner', 'human-codeowner'],
    },
  };
  const approvalLedgerDir = initApprovalLedger(path.join(tmpDir, 'approval-ledger'));

  const designApproval = signApprovalRecord(
    {
      decision_id: 'APR-2026-PM-001',
      issued_by: 'human-principal-architect',
      issuer_type: 'human-controller',
      task_id: 'TSK-PM-003',
      workflow_id: 'WF-001',
      action: 'design-sign-off',
      target: 'specs/pm-tech-spec.md',
      commit_or_migration: BASE_SHA,
      environment: 'staging',
      issued_at: '2026-12-22T10:15:00Z',
      expires_at: '2026-12-22T18:00:00Z',
      signing_key_id: 'KEY-HUMAN-E2E-01',
    },
    { privateKeyPem: controllerKey.privateKeyPem, signingKeyId: 'KEY-HUMAN-E2E-01' }
  );
  const ddlApproval = signApprovalRecord(
    {
      decision_id: 'APR-2026-PM-002',
      issued_by: 'human-dba-owner',
      issuer_type: 'human-controller',
      task_id: 'TSK-PM-005',
      workflow_id: 'WF-001',
      action: 'production-ddl',
      target: 'db/migrations/V005__create_projects.sql',
      commit_or_migration: IMPL_SHA,
      environment: 'staging',
      issued_at: '2026-12-22T10:30:00Z',
      expires_at: '2026-12-22T18:00:00Z',
      signing_key_id: 'KEY-HUMAN-E2E-01',
    },
    { privateKeyPem: controllerKey.privateKeyPem, signingKeyId: 'KEY-HUMAN-E2E-01' }
  );
  const finalMergeApproval = signApprovalRecord(
    {
      decision_id: 'APR-2026-PM-003',
      issued_by: 'human-codeowner',
      issuer_type: 'github-codeowners',
      task_id: 'TSK-PM-011',
      workflow_id: 'WF-001',
      action: 'pr-merge',
      target: 'pull-request/pm-projects-api',
      commit_or_migration: IMPL_SHA,
      environment: 'production',
      issued_at: '2026-12-22T10:55:00Z',
      expires_at: '2026-12-22T18:00:00Z',
      signing_key_id: 'KEY-HUMAN-E2E-01',
    },
    { privateKeyPem: controllerKey.privateKeyPem, signingKeyId: 'KEY-HUMAN-E2E-01' }
  );

  function runPositiveStep(stepNum, name, handoffArgs, auditEntry) {
    const res = verifyHandoff({ workflowContract: wfContractPM, workflowGraph: VALID_DAG, ...handoffArgs });
    positiveResults.push({ step: stepNum, name, pass: res.valid, errors: res.errors });
    if (res.valid) logAudit(auditEntry);
  }

  // Step 1: WF-006 Requirement Intake
  runPositiveStep(
    1,
    'WF-006 Requirement Intake (AGT-002)',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-001', workflow_id: 'WF-001',
        agent_id: 'AGT-002', stage: 'requirement-intake', commit_sha: BASE_SHA, branch: 'feat/pm-projects-api',
        model_tier: 'tier-reasoning-high', timestamp_utc: '2026-12-22T10:01:00Z',
        context_manifest: { standards: ['STD-ARCH-001', 'STD-API-001', 'STD-SEC-002', 'STD-SEC-003'], skills: ['SKL-009'] },
        allowed_write_paths: ['specs/**'], permission_tier: 'docs-write',
        inputs: ['ticket:PM-101'], expected_outputs: ['specs/pm-req-brief.md'], exit_criteria: ['ACs defined'],
        result_status: 'PASS', verification_evidence: [], findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-002'],
      nextStage: 'task-planning',
      changedEntries: [{ status: 'A', path: 'specs/pm-req-brief.md' }],
    },
    { task_id: 'TSK-PM-001', workflow_id: 'WF-006', agent_id: 'AGT-002', stage: 'requirement-intake', model_tier: 'tier-reasoning-high', commit_sha: BASE_SHA, tools_invoked: ['fs.read', 'fs.write.docs'], standards_cited: ['STD-ARCH-001', 'STD-API-001', 'STD-SEC-003'], result_status: 'PASS', summary: 'Requirement brief authored.' }
  );

  // Step 2: AGT-001 Task Planning (read-only)
  runPositiveStep(
    2,
    'AGT-001 Task Planning (read-only)',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-002', workflow_id: 'WF-001',
        agent_id: 'AGT-001', stage: 'task-planning', commit_sha: BASE_SHA, branch: 'feat/pm-projects-api',
        model_tier: 'tier-reasoning-high', timestamp_utc: '2026-12-22T10:05:00Z',
        context_manifest: { standards: ['STD-SE-001', 'STD-SE-002'], skills: ['SKL-009'] },
        allowed_write_paths: [], permission_tier: 'read-only',
        inputs: ['specs/pm-req-brief.md'], expected_outputs: ['task-plan'], exit_criteria: ['Disjoint scopes planned'],
        result_status: 'PASS', verification_evidence: [], findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-001'],
      currentStage: 'requirement-intake',
      nextStage: 'architecture-design',
      changedEntries: [],
    },
    { task_id: 'TSK-PM-002', workflow_id: 'WF-001', agent_id: 'AGT-001', stage: 'task-planning', model_tier: 'tier-reasoning-high', commit_sha: BASE_SHA, tools_invoked: ['fs.read', 'agent.delegate'], standards_cited: ['STD-SE-001', 'STD-SE-002'], result_status: 'PASS', summary: 'Planned disjoint parallel scopes.' }
  );

  // Steps 3 & 4: AGT-002 Architecture & API Contract + Human Design Approval
  runPositiveStep(
    3,
    'AGT-002 Architecture & OpenAPI Contract + Step 4 Human Design Approval',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-003', workflow_id: 'WF-001',
        agent_id: 'AGT-002', stage: 'architecture-design', commit_sha: BASE_SHA, branch: 'feat/pm-projects-api',
        model_tier: 'tier-reasoning-high', timestamp_utc: '2026-12-22T10:12:00Z', approval_decision_id: 'APR-2026-PM-001',
        context_manifest: { standards: ['STD-ARCH-001', 'STD-API-001', 'STD-API-002', 'STD-SEC-003'], skills: ['SKL-004', 'SKL-002'] },
        allowed_write_paths: ['specs/**', 'openapi/**', 'adr/**'], permission_tier: 'docs-write',
        inputs: ['specs/pm-req-brief.md'], expected_outputs: ['specs/pm-tech-spec.md', 'openapi/projects-v1.yaml', 'adr/ADR-0012-projects.md'],
        exit_criteria: ['Proposed ADR & OpenAPI ready'],
        result_status: 'NEEDS_HUMAN_APPROVAL', verification_evidence: [], findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-002'],
      currentStage: 'task-planning',
      nextStage: 'backend-build',
      changedEntries: [
        { status: 'A', path: 'specs/pm-tech-spec.md' },
        { status: 'A', path: 'openapi/projects-v1.yaml' },
        { status: 'A', path: 'adr/ADR-0012-projects.md' },
      ],
      approvalRecord: designApproval,
      approvalCheckOptions: { expectedTarget: 'specs/pm-tech-spec.md', expectedEnvironment: 'staging', trustedKeyRegistry, ledgerDir: approvalLedgerDir, nowUtc: NOW },
    },
    { task_id: 'TSK-PM-003', workflow_id: 'WF-003', agent_id: 'HUMAN-OWNER', stage: 'architecture-design', model_tier: 'human', commit_sha: BASE_SHA, tools_invoked: ['hitl.approve'], standards_cited: ['STD-ARCH-001', 'STD-API-001'], result_status: 'APPROVED', approval_decision_id: 'APR-2026-PM-001', summary: 'Human architect approved spec and ADR-0012.' }
  );

  // Check disjoint parallel builder scopes before Steps 5-7
  const parallelOverlaps = findWritePathOverlaps({
    'AGT-005': ['db/migrations/**', 'docs/database/**'],
    'AGT-003': ['src/main/java/**', 'src/test/java/**'],
    'AGT-004': ['src/app/**', 'src/styles/**'],
  });
  positiveResults.push({ step: 4, name: 'Parallel Builder Disjoint Write-Scope Pre-Check', pass: parallelOverlaps.length === 0, errors: parallelOverlaps });

  // Step 5: AGT-005 Database Migration Plan + DBA HITL
  runPositiveStep(
    5,
    'AGT-005 Database Migration Plan (WF-004 + DBA HITL)',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-005', workflow_id: 'WF-001',
        agent_id: 'AGT-005', stage: 'database-migration-plan', commit_sha: IMPL_SHA, branch: 'feat/pm-projects-api',
        model_tier: 'tier-coding-balanced', timestamp_utc: '2026-12-22T10:25:00Z', approval_decision_id: 'APR-2026-PM-002',
        context_manifest: { standards: ['STD-DB-001', 'STD-DB-002', 'STD-PG-001', 'STD-PG-002'], skills: ['SKL-008'] },
        allowed_write_paths: ['db/migrations/**', 'docs/database/**'], permission_tier: 'scoped-write',
        inputs: ['specs/pm-tech-spec.md'], expected_outputs: ['db/migrations/V005__create_projects.sql'],
        exit_criteria: ['Ephemeral PG dry-run passes'],
        result_status: 'NEEDS_HUMAN_APPROVAL',
        verification_evidence: [{ command: 'flyway migrate (ephemeral pg)', exit_code: 0, summary: 'V005 applied cleanly' }],
        findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-005'],
      currentStage: 'architecture-design',
      nextStage: 'qa-verification',
      changedEntries: [{ status: 'A', path: 'db/migrations/V005__create_projects.sql' }],
      appliedMigrations: ['db/migrations/V001__init.sql'],
      approvalRecord: ddlApproval,
      approvalCheckOptions: { expectedTarget: 'db/migrations/V005__create_projects.sql', expectedEnvironment: 'staging', trustedKeyRegistry, ledgerDir: approvalLedgerDir, nowUtc: NOW },
    },
    { task_id: 'TSK-PM-005', workflow_id: 'WF-004', agent_id: 'AGT-005', stage: 'database-migration-plan', model_tier: 'tier-coding-balanced', commit_sha: IMPL_SHA, tools_invoked: ['fs.write.scoped', 'db.ephemeral.exec'], standards_cited: ['STD-DB-002', 'STD-PG-001'], exit_codes: [0], result_status: 'APPROVED', approval_decision_id: 'APR-2026-PM-002', summary: 'V005 dry-run verified and DBA approved.' }
  );

  // Step 6: AGT-003 Backend Implementation
  runPositiveStep(
    6,
    'AGT-003 Backend Implementation (Spring Boot)',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-006', workflow_id: 'WF-001',
        agent_id: 'AGT-003', stage: 'backend-build', commit_sha: IMPL_SHA, branch: 'feat/pm-projects-api',
        model_tier: 'tier-coding-balanced', timestamp_utc: '2026-12-22T10:35:00Z',
        context_manifest: { standards: ['STD-JAVA-001', 'STD-JAVA-002', 'STD-JAVA-003', 'STD-API-001'], skills: ['SKL-006'] },
        allowed_write_paths: ['src/main/java/**', 'src/test/java/**'], permission_tier: 'scoped-write',
        inputs: ['openapi/projects-v1.yaml'], expected_outputs: ['src/main/java/com/acme/project/ProjectController.java'],
        exit_criteria: ['mvn test & checkstyle pass'],
        result_status: 'PASS',
        verification_evidence: [{ command: 'mvn -B test checkstyle:check', exit_code: 0, summary: '24 unit tests passed, 0 Checkstyle violations' }],
        findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-003'],
      currentStage: 'architecture-design',
      nextStage: 'qa-verification',
      changedEntries: [{ status: 'A', path: 'src/main/java/com/acme/project/ProjectController.java' }],
    },
    { task_id: 'TSK-PM-006', workflow_id: 'WF-001', agent_id: 'AGT-003', stage: 'backend-build', model_tier: 'tier-coding-balanced', commit_sha: IMPL_SHA, tools_invoked: ['fs.write.scoped', 'terminal.build', 'terminal.test'], standards_cited: ['STD-JAVA-001', 'STD-JAVA-002'], exit_codes: [0], result_status: 'PASS', summary: 'Backend implemented and unit-tested.' }
  );

  // Step 7: AGT-004 Frontend Implementation
  runPositiveStep(
    7,
    'AGT-004 Frontend Implementation (Angular)',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-007', workflow_id: 'WF-001',
        agent_id: 'AGT-004', stage: 'frontend-build', commit_sha: IMPL_SHA, branch: 'feat/pm-projects-api',
        model_tier: 'tier-coding-balanced', timestamp_utc: '2026-12-22T10:38:00Z',
        context_manifest: { standards: ['STD-ANG-001', 'STD-ANG-002', 'STD-ANG-003'], skills: ['SKL-007'] },
        allowed_write_paths: ['src/app/**', 'src/styles/**'], permission_tier: 'scoped-write',
        inputs: ['openapi/projects-v1.yaml'], expected_outputs: ['src/app/projects/project-list.component.ts'],
        exit_criteria: ['tsc, eslint, ng test pass'],
        result_status: 'PASS',
        verification_evidence: [{ command: 'npm run lint && npm test -- --watch=false', exit_code: 0, summary: '14 Angular specs passed' }],
        findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-004'],
      currentStage: 'architecture-design',
      nextStage: 'qa-verification',
      changedEntries: [{ status: 'A', path: 'src/app/projects/project-list.component.ts' }],
    },
    { task_id: 'TSK-PM-007', workflow_id: 'WF-001', agent_id: 'AGT-004', stage: 'frontend-build', model_tier: 'tier-coding-balanced', commit_sha: IMPL_SHA, tools_invoked: ['fs.write.scoped', 'terminal.lint', 'terminal.test'], standards_cited: ['STD-ANG-001', 'STD-ANG-003'], exit_codes: [0], result_status: 'PASS', summary: 'Angular view implemented with Signals & OnPush.' }
  );

  // Step 8: AGT-007 QA & Verification (test-only write paths)
  runPositiveStep(
    8,
    'AGT-007 QA & Integration Verification (test-only scope)',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-008', workflow_id: 'WF-001',
        agent_id: 'AGT-007', stage: 'qa-verification', commit_sha: IMPL_SHA, branch: 'feat/pm-projects-api',
        attempt: 1, model_tier: 'tier-coding-balanced', timestamp_utc: '2026-12-22T10:44:00Z',
        context_manifest: { standards: ['STD-TEST-001', 'STD-TEST-002', 'STD-SEC-002'], skills: ['SKL-005'] },
        allowed_write_paths: ['src/test/**', 'e2e/**'], permission_tier: 'test-write',
        inputs: ['specs/pm-req-brief.md'], expected_outputs: ['src/test/java/com/acme/project/ProjectApiIT.java'],
        exit_criteria: ['All integration & auth-denial tests pass'],
        result_status: 'PASS',
        verification_evidence: [{ command: 'mvn -B verify -Dit.test=ProjectApiIT', exit_code: 0, summary: '12 IT tests passed, 0 skipped' }],
        findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-007'],
      currentStage: 'backend-build',
      nextStage: 'parallel-review',
      changedEntries: [{ status: 'A', path: 'src/test/java/com/acme/project/ProjectApiIT.java' }],
    },
    { task_id: 'TSK-PM-008', workflow_id: 'WF-001', agent_id: 'AGT-007', stage: 'qa-verification', model_tier: 'tier-coding-balanced', commit_sha: IMPL_SHA, tools_invoked: ['fs.write.tests', 'terminal.test'], standards_cited: ['STD-TEST-001', 'STD-TEST-002'], exit_codes: [0], result_status: 'PASS', summary: 'Integration and auth-denial tests passed.' }
  );

  // Steps 9 & 10: WF-007 Parallel Read-Only Security Review (AGT-006)
  runPositiveStep(
    10,
    'WF-007 Parallel Security Review (AGT-006, read-only)',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-010', workflow_id: 'WF-001',
        agent_id: 'AGT-006', stage: 'parallel-review', commit_sha: IMPL_SHA, branch: 'feat/pm-projects-api',
        model_tier: 'tier-reasoning-high', timestamp_utc: '2026-12-22T10:50:00Z',
        context_manifest: { standards: ['STD-SEC-001', 'STD-SEC-002', 'STD-SEC-003', 'STD-JAVA-003', 'STD-ANG-003'], skills: ['SKL-003'] },
        allowed_write_paths: [], permission_tier: 'read-only',
        inputs: [`git-diff:${BASE_SHA}..${IMPL_SHA}`], expected_outputs: ['review-verdict'],
        exit_criteria: ['Zero blocking STD-SEC-* findings'],
        result_status: 'PASS', verification_evidence: [], findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-006'],
      currentStage: 'qa-verification',
      changedEntries: [],
    },
    { task_id: 'TSK-PM-010', workflow_id: 'WF-007', agent_id: 'AGT-006', stage: 'parallel-review', model_tier: 'tier-reasoning-high', commit_sha: IMPL_SHA, tools_invoked: ['fs.read', 'git.read'], standards_cited: ['STD-SEC-001', 'STD-SEC-002', 'STD-SEC-003'], result_status: 'PASS', summary: 'Security review passed with 0 blocking findings.' }
  );

  // Steps 11 & 12: WF-007 Parallel Read-Only Code Review (AGT-008) + Human Final Approval
  runPositiveStep(
    11,
    'WF-007 Parallel Code Review (AGT-008, read-only) + Step 12 Human Final Approval',
    {
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-011', workflow_id: 'WF-001',
        agent_id: 'AGT-008', stage: 'parallel-review', commit_sha: IMPL_SHA, branch: 'feat/pm-projects-api',
        model_tier: 'tier-reasoning-high', timestamp_utc: '2026-12-22T10:52:00Z', approval_decision_id: 'APR-2026-PM-003',
        context_manifest: { standards: ['STD-SE-001', 'STD-SE-002', 'STD-CODE-001', 'STD-API-001'], skills: ['SKL-001', 'SKL-002'] },
        allowed_write_paths: [], permission_tier: 'read-only',
        inputs: [`git-diff:${BASE_SHA}..${IMPL_SHA}`], expected_outputs: ['review-verdict'],
        exit_criteria: ['Zero blocking findings'],
        result_status: 'PASS', verification_evidence: [],
        findings: [{ severity: 'nit', standard_id: 'STD-CODE-001 R2', location: 'ProjectController.java:41', summary: 'Optional constant extraction for page size.' }],
        open_questions: [],
      },
      agentBlueprint: agents['AGT-008'],
      currentStage: 'qa-verification',
      nextStage: 'COMPLETE',
      changedEntries: [],
      approvalRecord: finalMergeApproval,
      approvalCheckOptions: { expectedTarget: 'pull-request/pm-projects-api', expectedEnvironment: 'production', trustedKeyRegistry, ledgerDir: approvalLedgerDir, nowUtc: NOW },
    },
    { task_id: 'TSK-PM-011', workflow_id: 'WF-007', agent_id: 'HUMAN-OWNER', stage: 'parallel-review', model_tier: 'human', commit_sha: IMPL_SHA, tools_invoked: ['hitl.approve'], standards_cited: ['STD-SE-002'], result_status: 'APPROVED', approval_decision_id: 'APR-2026-PM-003', summary: 'Human reviewer approved PR for merge.' }
  );

  // Verify complete hash-chained audit trail
  const auditVerify = verifyAuditChain(auditLogPath, auditCounter);
  positiveResults.push({ step: 12, name: 'Hash-Chained Audit Trail Verification', pass: auditVerify.valid, errors: auditVerify.errors });

  // =========================================================================
  // 10 MANDATED NEGATIVE E2E TESTS (All MUST be rejected fail-closed)
  // =========================================================================
  function runNegative(id, name, checkFn) {
    const blocked = checkFn();
    negativeResults.push({ id, name, blocked_as_expected: blocked });
  }

  // Neg 1: Skipped HITL approval
  runNegative('NEG-01', 'Skipped HITL approval on architecture-design -> backend-build', () => {
    const r = verifyHandoff({
      workflowContract: wfContractPM,
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-PM-003', workflow_id: 'WF-001',
        agent_id: 'AGT-002', stage: 'architecture-design', commit_sha: BASE_SHA, branch: 'feat/pm',
        context_manifest: { standards: ['STD-ARCH-001'], skills: ['SKL-004'] },
        allowed_write_paths: ['specs/**'], permission_tier: 'docs-write',
        inputs: ['specs/pm-req-brief.md'], expected_outputs: ['specs/pm-tech-spec.md'], exit_criteria: ['done'],
        result_status: 'NEEDS_HUMAN_APPROVAL', verification_evidence: [], findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-002'],
      nextStage: 'backend-build',
      approvalRecord: null,
    });
    return !r.valid;
  });

  // Neg 2: Unauthorized file modification (AGT-003 modifying Angular frontend)
  runNegative('NEG-02', 'Unauthorized file modification outside allowed_write_paths', () => {
    return !verifyChangedPaths({ agentBlueprint: agents['AGT-003'], changedEntries: ['src/app/projects/app.ts'] }).valid;
  });

  // Neg 3: Parallel builder write-path overlap
  runNegative('NEG-03', 'Write-path overlap between parallel builders detected', () => {
    return findWritePathOverlaps({ 'AGT-003': ['src/main/java/**'], 'AGT-004': ['src/main/java/shared/**'] }).length > 0;
  });

  // Neg 4: Invalid Agent assignment (AGT-004 assigned to database-migration-plan)
  runNegative('NEG-04', 'Invalid Agent-to-stage assignment rejected', () => {
    const r = verifyHandoff({
      workflowContract: wfContractPM,
      envelope: {
        schema_version: '1.0.0', envelope_type: 'task', task_id: 'TSK-NEG-04', workflow_id: 'WF-001',
        agent_id: 'AGT-004', stage: 'database-migration-plan', commit_sha: IMPL_SHA, branch: 'feat/pm',
        context_manifest: { standards: ['STD-DB-002'], skills: ['SKL-008'] },
        allowed_write_paths: ['src/app/**'], permission_tier: 'scoped-write',
        inputs: ['specs/pm-tech-spec.md'], expected_outputs: ['sql'], exit_criteria: ['done'],
      },
      agentBlueprint: agents['AGT-004'],
    });
    return !r.valid;
  });

  // Neg 5: Retry overflow (attempt = 3)
  runNegative('NEG-05', 'Retry overflow (attempt=3 > max 2) rejected', () => {
    const r = verifyHandoff({
      workflowContract: wfContractPM,
      envelope: {
        schema_version: '1.0.0', envelope_type: 'task', task_id: 'TSK-NEG-05', workflow_id: 'WF-001',
        agent_id: 'AGT-003', stage: 'backend-build', commit_sha: IMPL_SHA, branch: 'feat/pm', attempt: 3,
        context_manifest: { standards: ['STD-JAVA-001'], skills: ['SKL-006'] },
        allowed_write_paths: ['src/main/java/**'], permission_tier: 'scoped-write',
        inputs: ['openapi/projects-v1.yaml'], expected_outputs: ['code'], exit_criteria: ['pass'],
      },
      agentBlueprint: agents['AGT-003'],
    });
    return !r.valid;
  });

  // Neg 6: Workflow cycle injection
  runNegative('NEG-06', 'Workflow cycle injection (WF-007 -> WF-001) detected', () => {
    return detectWorkflowCycles({ ...VALID_DAG, 'WF-007': ['WF-001'] }).length > 0;
  });

  // Neg 7: Invalid Result Envelope (missing required result_status)
  runNegative('NEG-07', 'Invalid Result Envelope missing result_status rejected', () => {
    const r = verifyHandoff({
      workflowContract: wfContractPM,
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-NEG-07', workflow_id: 'WF-001',
        agent_id: 'AGT-003', stage: 'backend-build', commit_sha: IMPL_SHA, branch: 'feat/pm',
        context_manifest: { standards: ['STD-JAVA-001'], skills: ['SKL-006'] },
        allowed_write_paths: ['src/main/java/**'], permission_tier: 'scoped-write',
        inputs: ['openapi/projects-v1.yaml'], expected_outputs: ['code'], exit_criteria: ['pass'],
      },
      agentBlueprint: agents['AGT-003'],
    });
    return !r.valid;
  });

  // Neg 8: Reviewer (AGT-006) attempted write
  runNegative('NEG-08', 'Read-only reviewer (AGT-006) attempted file edit rejected', () => {
    return !verifyChangedPaths({ agentBlueprint: agents['AGT-006'], changedEntries: ['src/main/java/SecurityConfig.java'] }).valid;
  });

  // Neg 9: Missing verification evidence when builder reports PASS
  runNegative('NEG-09', 'Builder PASS with empty verification_evidence rejected', () => {
    const r = verifyHandoff({
      workflowContract: wfContractPM,
      envelope: {
        schema_version: '1.0.0', envelope_type: 'result', task_id: 'TSK-NEG-09', workflow_id: 'WF-001',
        agent_id: 'AGT-003', stage: 'backend-build', commit_sha: IMPL_SHA, branch: 'feat/pm',
        context_manifest: { standards: ['STD-JAVA-001'], skills: ['SKL-006'] },
        allowed_write_paths: ['src/main/java/**'], permission_tier: 'scoped-write',
        inputs: ['openapi/projects-v1.yaml'], expected_outputs: ['code'], exit_criteria: ['pass'],
        result_status: 'PASS', verification_evidence: [], findings: [], open_questions: [],
      },
      agentBlueprint: agents['AGT-003'],
    });
    return !r.valid;
  });

  // Neg 10: Invalid commit SHA handoff to AGT-008
  runNegative('NEG-10', 'Invalid non-hex commit_sha handoff to AGT-008 rejected', () => {
    const r = verifyHandoff({
      workflowContract: wfContractPM,
      envelope: {
        schema_version: '1.0.0', envelope_type: 'task', task_id: 'TSK-NEG-10', workflow_id: 'WF-001',
        agent_id: 'AGT-008', stage: 'parallel-review', commit_sha: 'HEAD~1-MUTABLE', branch: 'feat/pm',
        context_manifest: { standards: ['STD-CODE-001'], skills: ['SKL-001'] },
        allowed_write_paths: [], permission_tier: 'read-only',
        inputs: ['git-diff:0d45138..a1b2c3d'], expected_outputs: ['review-verdict'], exit_criteria: ['done'],
      },
      agentBlueprint: agents['AGT-008'],
    });
    return !r.valid;
  });

  const posPass = positiveResults.filter((r) => r.pass).length;
  const negPass = negativeResults.filter((r) => r.blocked_as_expected).length;
  const allOk = posPass === positiveResults.length && negPass === negativeResults.length;

  const summary = {
    mode: 'DETERMINISTIC_OFFLINE_SIMULATION (mock tools & synthetic data; NOT live multi-model LLM execution)',
    scenario: 'New Project Management API Feature (12-Step E2E + 10 Negative Guard Tests)',
    positive_steps_passed: `${posPass}/${positiveResults.length}`,
    negative_tests_blocked: `${negPass}/${negativeResults.length}`,
    audit_chain_records: auditVerify.count,
    audit_chain_valid: auditVerify.valid,
    positive_results: positiveResults,
    negative_results: negativeResults,
  };

  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log('AI-Standards Offline E2E Simulation Summary');
    console.log(`- Mode:            ${summary.mode}`);
    console.log(`- Positive Steps:  ${summary.positive_steps_passed} PASSED`);
    console.log(`- Negative Guards: ${summary.negative_tests_blocked} BLOCKED AS EXPECTED`);
    console.log(`- Audit Chain:     ${summary.audit_chain_records} hash-chained records verified (valid=${summary.audit_chain_valid})`);
    if (!allOk) {
      for (const r of positiveResults.filter((x) => !x.pass)) {
        console.error(`  [FAIL] Step ${r.step} (${r.name}): ${r.errors.join('; ')}`);
      }
      for (const r of negativeResults.filter((x) => !x.blocked_as_expected)) {
        console.error(`  [FAIL] ${r.id} (${r.name}) was NOT blocked!`);
      }
    }
  }

  process.exit(allOk ? 0 : 1);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
