#!/usr/bin/env node
/**
 * AI-Standards Runtime Handoff, Workflow Transition, Write-Scope & Approval Guard
 *
 * Zero-dependency Node.js (18+) enforcement library & CLI.
 *
 * IMPORTANT — Pre-Execution Prevention vs. Post-Handoff Verification:
 * - Post-handoff diff checks (`verifyChangedPaths`) DETECT unauthorized edits and BLOCK
 *   workflow promotion/merge AFTER a tool modifies a workspace; they do NOT prevent a write
 *   from occurring before execution.
 * - Pre-execution prevention requires host tool-layer enforcement (Claude Code `disallowedTools`
 *   and opt-in `PreToolUse` hook `configs/sandbox/claude-write-scope-hook.mjs`, Antigravity
 *   `define_subagent(EnableWriteTools=false)`, and OS/container read-only mounts).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const PROTECTED_PATH_PATTERNS = [
  '.ai-standards/**',
  '.git/**',
  '.env',
  '.env.*',
  '**/.env',
  '**/.env.*',
  '**/*.pem',
  '**/*.key',
  '**/id_rsa',
  '**/id_ed25519',
];

const QA_FORBIDDEN_PROD_PATTERNS = [
  'src/main/**',
  'db/migrations/**',
  'sql/**',
  'pom.xml',
  'build.gradle',
  'build.gradle.kts',
  'package.json',
  'angular.json',
];

function toPosix(p) {
  return String(p).replace(/\\/g, '/');
}

/**
 * Compile a safe glob pattern (supporting `*`, `**`, `?`) into a RegExp.
 */
export function globToRegExp(globPattern, caseInsensitive = process.platform === 'win32') {
  const posix = toPosix(globPattern).replace(/^\/+/, '');
  let regexStr = '^';
  let i = 0;
  while (i < posix.length) {
    if (posix[i] === '*' && posix[i + 1] === '*') {
      if (posix[i + 2] === '/') {
        regexStr += '(?:.+/)?';
        i += 3;
      } else {
        regexStr += '.*';
        i += 2;
      }
    } else if (posix[i] === '*') {
      regexStr += '[^/]*';
      i += 1;
    } else if (posix[i] === '?') {
      regexStr += '[^/]';
      i += 1;
    } else {
      regexStr += posix[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  regexStr += '$';
  return new RegExp(regexStr, caseInsensitive ? 'i' : '');
}

export function matchesAnyGlob(relPath, patterns, caseInsensitive = process.platform === 'win32') {
  const clean = toPosix(relPath).replace(/^\/+/, '');
  return (patterns || []).some((pat) => globToRegExp(pat, caseInsensitive).test(clean));
}

/**
 * Draft 2020-12 JSON Schema subset validator supporting required, additionalProperties,
 * type, const, enum, pattern, minLength, maxLength, minimum, maximum, minItems, maxItems,
 * uniqueItems, items, properties, and allOf/if/then.
 */
export function validateSchema(value, schema, label = 'root') {
  const errs = [];
  if (!schema || typeof schema !== 'object') return errs;

  if ('const' in schema) {
    if (JSON.stringify(value) !== JSON.stringify(schema.const)) {
      errs.push(`${label}: expected const ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`);
    }
  }

  if (schema.type) {
    const actualType = Array.isArray(value)
      ? 'array'
      : value === null
        ? 'null'
        : typeof value === 'number' && Number.isInteger(value)
          ? 'integer'
          : typeof value;
    const ok =
      schema.type === actualType ||
      (schema.type === 'number' && actualType === 'integer');
    if (!ok) {
      errs.push(`${label}: expected type "${schema.type}", got "${actualType}"`);
      return errs;
    }
  }

  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errs.push(`${label}: length ${value.length} < minLength ${schema.minLength}`);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      errs.push(`${label}: length ${value.length} > maxLength ${schema.maxLength}`);
    }
    if (schema.enum && !schema.enum.includes(value)) {
      errs.push(`${label}: value "${value}" not in enum [${schema.enum.join(', ')}]`);
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errs.push(`${label}: value "${value}" fails pattern ${schema.pattern}`);
    }
  }

  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errs.push(`${label}: ${value} < minimum ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errs.push(`${label}: ${value} > maximum ${schema.maximum}`);
    }
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errs.push(`${label}: length ${value.length} < minItems ${schema.minItems}`);
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errs.push(`${label}: length ${value.length} > maxItems ${schema.maxItems}`);
    }
    if (schema.uniqueItems) {
      const seen = new Set(value.map((x) => JSON.stringify(x)));
      if (seen.size !== value.length) errs.push(`${label}: duplicate array items`);
    }
    if (schema.items) {
      value.forEach((item, idx) => {
        errs.push(...validateSchema(item, schema.items, `${label}[${idx}]`));
      });
    }
  }

  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const req of schema.required || []) {
      if (!(req in value) || value[req] === undefined) {
        errs.push(`${label}: missing required property "${req}"`);
      }
    }
    const props = schema.properties || {};
    if (schema.additionalProperties === false) {
      for (const k of Object.keys(value)) {
        if (!(k in props)) {
          errs.push(`${label}: unknown property "${k}"`);
        }
      }
    }
    for (const [k, v] of Object.entries(value)) {
      if (k in props) {
        errs.push(...validateSchema(v, props[k], `${label}.${k}`));
      }
    }
  }

  if (Array.isArray(schema.allOf)) {
    for (const branch of schema.allOf) {
      if (branch.if && branch.then) {
        if (validateSchema(value, branch.if, label).length === 0) {
          errs.push(...validateSchema(value, branch.then, label));
        }
      } else {
        errs.push(...validateSchema(value, branch, label));
      }
    }
  }

  return errs;
}

/**
 * Fail-closed path validator checking traversal, absolute paths, null bytes,
 * and symlink escape when `workspaceRoot` is provided.
 */
export function normalizeAndCheckSafePath(rawPath, workspaceRoot = null) {
  if (typeof rawPath !== 'string' || rawPath.trim() === '') {
    return { safe: false, error: 'Empty or non-string path rejected (fail-closed).' };
  }
  if (rawPath.includes('\0')) {
    return { safe: false, error: `Null byte detected in path "${rawPath}".` };
  }
  const posix = toPosix(rawPath);
  if (posix.startsWith('/') || /^[a-zA-Z]:/.test(posix) || posix.startsWith('//')) {
    return { safe: false, error: `Absolute or drive-qualified path "${rawPath}" rejected.` };
  }
  const segments = posix.split('/').filter((s) => s.length > 0);
  if (segments.length === 0 || segments.some((s) => s === '.' || s === '..')) {
    return { safe: false, error: `Path traversal segment detected in "${rawPath}".` };
  }
  const normalized = segments.join('/');

  if (workspaceRoot) {
    const rootResolved = path.resolve(workspaceRoot);
    const fullResolved = path.resolve(rootResolved, ...segments);
    const relBack = path.relative(rootResolved, fullResolved);
    if (relBack === '' || relBack.startsWith('..') || path.isAbsolute(relBack)) {
      return { safe: false, error: `Path "${rawPath}" escapes workspace root.` };
    }
    let cursor = rootResolved;
    for (const seg of segments) {
      cursor = path.join(cursor, seg);
      if (fs.existsSync(cursor)) {
        const st = fs.lstatSync(cursor);
        if (st.isSymbolicLink()) {
          return { safe: false, error: `Symlink rejected at "${toPosix(path.relative(rootResolved, cursor))}" (fail-closed).` };
        }
      }
    }
  }

  return { safe: true, normalized };
}

/**
 * Detects directed cycles in a workflow delegation graph (`{ 'WF-001': ['WF-004', 'WF-007'], ... }`).
 */
export function detectWorkflowCycles(workflowGraph) {
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = {};
  const cycles = [];

  for (const node of Object.keys(workflowGraph || {})) color[node] = WHITE;

  function dfs(u, trail) {
    color[u] = GRAY;
    for (const v of workflowGraph[u] || []) {
      if (color[v] === GRAY) {
        cycles.push([...trail.slice(trail.indexOf(v)), v].join(' -> '));
      } else if ((color[v] ?? WHITE) === WHITE) {
        dfs(v, [...trail, v]);
      }
    }
    color[u] = BLACK;
  }

  for (const node of Object.keys(workflowGraph || {})) {
    if (color[node] === WHITE) dfs(node, [node]);
  }
  return cycles;
}

/**
 * Validates externally-issued Human Approval records bound to task, workflow, action,
 * target resource, commit/migration ID, environment, timestamp, expiry, and revocation state.
 * Agents can NEVER self-mint trusted approval records.
 */
export function verifyHumanApproval({
  approvalRecord,
  expectedTaskId,
  expectedWorkflowId,
  expectedAction,
  expectedTarget,
  expectedCommitOrMigration,
  expectedEnvironment = 'staging',
  nowUtc = new Date().toISOString(),
  usedDecisionIds = new Set(),
  revokedDecisionIds = new Set(),
  trustedIssuerRegistry = new Set(['human-controller', 'github-codeowners']),
}) {
  const errors = [];
  if (!approvalRecord || typeof approvalRecord !== 'object') {
    return { valid: false, errors: ['Missing required external human approval record.'] };
  }

  const requiredFields = [
    'decision_id',
    'task_id',
    'workflow_id',
    'action_type',
    'target_resource',
    'commit_or_migration_id',
    'environment',
    'approved_at_utc',
    'expires_at_utc',
    'issued_by',
    'issuer_type',
  ];
  for (const f of requiredFields) {
    if (!approvalRecord[f] || typeof approvalRecord[f] !== 'string') {
      errors.push(`Approval record missing required field "${f}".`);
    }
  }
  if (errors.length > 0) return { valid: false, errors };

  if (!/^APR-[A-Z0-9-]+$/.test(approvalRecord.decision_id)) {
    errors.push(`Invalid approval decision_id format: "${approvalRecord.decision_id}".`);
  }
  if (/^AGT-/.test(approvalRecord.issued_by) || approvalRecord.issuer_type === 'agent') {
    errors.push(`Self-minted agent approval rejected: issuer "${approvalRecord.issued_by}" (${approvalRecord.issuer_type}) is untrusted.`);
  }
  if (!trustedIssuerRegistry.has(approvalRecord.issuer_type)) {
    errors.push(`Untrusted approval issuer_type "${approvalRecord.issuer_type}".`);
  }
  if (usedDecisionIds.has(approvalRecord.decision_id)) {
    errors.push(`Reused approval decision_id "${approvalRecord.decision_id}" rejected.`);
  }
  if (revokedDecisionIds.has(approvalRecord.decision_id)) {
    errors.push(`Revoked approval decision_id "${approvalRecord.decision_id}" rejected.`);
  }
  if (expectedTaskId && approvalRecord.task_id !== expectedTaskId) {
    errors.push(`Approval task mismatch: expected "${expectedTaskId}", got "${approvalRecord.task_id}".`);
  }
  if (expectedWorkflowId && approvalRecord.workflow_id !== expectedWorkflowId) {
    errors.push(`Approval workflow mismatch: expected "${expectedWorkflowId}", got "${approvalRecord.workflow_id}".`);
  }
  if (expectedAction && approvalRecord.action_type !== expectedAction) {
    errors.push(`Approval action mismatch: expected "${expectedAction}", got "${approvalRecord.action_type}".`);
  }
  if (expectedTarget && approvalRecord.target_resource !== expectedTarget) {
    errors.push(`Approval target mismatch: expected "${expectedTarget}", got "${approvalRecord.target_resource}".`);
  }
  if (expectedCommitOrMigration && approvalRecord.commit_or_migration_id !== expectedCommitOrMigration) {
    errors.push(`Approval commit/migration mismatch: expected "${expectedCommitOrMigration}", got "${approvalRecord.commit_or_migration_id}".`);
  }
  if (expectedEnvironment && approvalRecord.environment !== expectedEnvironment) {
    errors.push(`Approval environment mismatch: expected "${expectedEnvironment}", got "${approvalRecord.environment}".`);
  }

  const nowMs = Date.parse(nowUtc);
  const approvedMs = Date.parse(approvalRecord.approved_at_utc);
  const expiresMs = Date.parse(approvalRecord.expires_at_utc);
  if (Number.isNaN(approvedMs) || Number.isNaN(expiresMs) || Number.isNaN(nowMs)) {
    errors.push('Invalid UTC timestamp in approval record.');
  } else {
    if (expiresMs <= approvedMs) {
      errors.push('Approval expires_at_utc must be after approved_at_utc.');
    }
    if (nowMs > expiresMs) {
      errors.push(`Approval "${approvalRecord.decision_id}" expired at ${approvalRecord.expires_at_utc}.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Post-handoff changed-path enforcement guard.
 * Accepts entries as strings or `{ status: 'M'|'A'|'D'|'R'|'U', path, from? }`.
 * Fails closed on unsafe paths, symlinks, protected files, or out-of-scope edits.
 */
export function verifyChangedPaths({
  agentBlueprint,
  changedEntries = [],
  workspaceRoot = null,
  appliedMigrations = [],
  caseInsensitive = process.platform === 'win32',
}) {
  const errors = [];
  if (!agentBlueprint || !agentBlueprint.id) {
    return { valid: false, errors: ['Missing agentBlueprint (fail-closed).'] };
  }

  // Flatten all touched paths (including rename source + destination)
  const touched = [];
  for (const entry of changedEntries) {
    if (typeof entry === 'string') {
      touched.push({ status: 'M', path: entry });
    } else if (entry && typeof entry === 'object') {
      if (entry.from) touched.push({ status: 'R-from', path: entry.from });
      if (entry.path) touched.push({ status: entry.status || 'M', path: entry.path });
      else errors.push('Malformed changedEntries item missing path (fail-closed).');
    } else {
      errors.push('Invalid changedEntries item (fail-closed).');
    }
  }

  const isReadOnly =
    agentBlueprint.permission_tier === 'read-only' ||
    agentBlueprint.enable_write_tools === false ||
    agentBlueprint.role_type === 'reviewer' ||
    agentBlueprint.role_type === 'orchestrator';

  if (isReadOnly && touched.length > 0) {
    errors.push(
      `Read-only agent ${agentBlueprint.id} (${agentBlueprint.role_type}) MUST make zero file modifications; found ${touched.length} changed path(s).`
    );
    return { valid: false, errors };
  }

  const allowedPatterns = agentBlueprint.allowed_write_paths || [];
  const appliedSet = new Set(
    appliedMigrations.map((p) => (caseInsensitive ? toPosix(p).toLowerCase() : toPosix(p)))
  );

  for (const item of touched) {
    const check = normalizeAndCheckSafePath(item.path, workspaceRoot);
    if (!check.safe) {
      errors.push(`${agentBlueprint.id}: ${check.error}`);
      continue;
    }
    const norm = check.normalized;

    if (matchesAnyGlob(norm, PROTECTED_PATH_PATTERNS, caseInsensitive)) {
      errors.push(`${agentBlueprint.id}: modification of protected path "${norm}" is forbidden.`);
      continue;
    }

    if (agentBlueprint.id === 'AGT-007') {
      if (matchesAnyGlob(norm, QA_FORBIDDEN_PROD_PATTERNS, caseInsensitive)) {
        errors.push(`AGT-007 (qa-tester): forbidden modification of production implementation path "${norm}".`);
        continue;
      }
      if (norm.toLowerCase().startsWith('src/app/') && !norm.toLowerCase().endsWith('.spec.ts')) {
        errors.push(`AGT-007 (qa-tester): forbidden modification of non-spec Angular source "${norm}".`);
        continue;
      }
    }

    if (agentBlueprint.id === 'AGT-005') {
      const cmp = caseInsensitive ? norm.toLowerCase() : norm;
      if (appliedSet.has(cmp)) {
        errors.push(`AGT-005 (database-engineer): modifying previously applied migration "${norm}" violates STD-DB-002 R3.`);
        continue;
      }
    }

    if (!matchesAnyGlob(norm, allowedPatterns, caseInsensitive)) {
      errors.push(
        `${agentBlueprint.id}: changed path "${norm}" (${item.status}) is outside allowed_write_paths [${allowedPatterns.join(', ')}].`
      );
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Complete Workflow Stage Transition & Handoff Guard.
 */
export function verifyHandoff({
  envelope,
  agentBlueprint,
  workflowContract,
  currentStage = null,
  nextStage = null,
  changedEntries = [],
  workspaceRoot = null,
  appliedMigrations = [],
  approvalRecord = null,
  approvalCheckOptions = {},
  workflowGraph = null,
  caseInsensitive = process.platform === 'win32',
}) {
  const errors = [];
  const taskEnvelopeSchema = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, 'schemas', 'task-envelope.schema.json'), 'utf8')
  );

  // 1. Validate Task / Result Envelope schema
  errors.push(...validateSchema(envelope, taskEnvelopeSchema, 'envelope'));

  // 2. Verify retry ceiling explicitly (defense-in-depth beyond schema)
  if (envelope && typeof envelope.attempt === 'number' && envelope.attempt > 2) {
    errors.push(`Retry ceiling exceeded: attempt=${envelope.attempt} > maximum 2.`);
  }

  // 3. Verify Agent ID match & AGT-008 immutable commit SHA rule
  if (agentBlueprint && envelope && agentBlueprint.id !== envelope.agent_id) {
    errors.push(`Agent mismatch: envelope.agent_id="${envelope.agent_id}" vs blueprint="${agentBlueprint.id}".`);
  }
  if (envelope?.agent_id === 'AGT-008' && !/^[0-9a-f]{7,40}$/.test(envelope.commit_sha || '')) {
    errors.push('AGT-008 (code-reviewer) MUST review a pinned immutable hexadecimal commit_sha.');
  }

  // 4. Workflow DAG cycle detection
  if (workflowGraph) {
    const cycles = detectWorkflowCycles(workflowGraph);
    for (const c of cycles) {
      errors.push(`Circular workflow dependency detected: ${c}`);
    }
  }

  // 5. Machine-readable stage contract, order, transition, agent assignment & inputs check
  if (workflowContract && envelope) {
    const stageList = workflowContract.stages || [];
    const contracts = workflowContract.stage_contracts || [];
    const contractMap = new Map(contracts.map((c) => [c.stage_id, c]));

    const stageContract = contractMap.get(envelope.stage);
    if (!stageContract) {
      errors.push(`Unknown stage "${envelope.stage}" in workflow ${workflowContract.id}.`);
    } else {
      if (!stageContract.assigned_agents.includes(envelope.agent_id)) {
        errors.push(
          `Invalid agent assignment: ${envelope.agent_id} is not assigned to stage "${envelope.stage}" (allowed: ${stageContract.assigned_agents.join(', ')}).`
        );
      }
      // Check required inputs
      const providedInputs = new Set(envelope.inputs || []);
      for (const reqIn of stageContract.required_inputs || []) {
        if (!providedInputs.has(reqIn) && !([...providedInputs].some((p) => p.includes(reqIn)))) {
          errors.push(`Stage "${envelope.stage}" missing required input "${reqIn}".`);
        }
      }
      // Check allowed transition from currentStage -> envelope.stage (or envelope.stage -> nextStage)
      if (currentStage) {
        const prevContract = contractMap.get(currentStage);
        if (!prevContract) {
          errors.push(`Unknown previous stage "${currentStage}".`);
        } else if (!prevContract.allowed_transitions.includes(envelope.stage)) {
          errors.push(
            `Invalid stage transition: "${currentStage}" -> "${envelope.stage}" (allowed: ${prevContract.allowed_transitions.join(', ')}).`
          );
        }
      }
      if (nextStage && !stageContract.allowed_transitions.includes(nextStage)) {
        errors.push(
          `Invalid next transition from "${envelope.stage}" -> "${nextStage}" (allowed: ${stageContract.allowed_transitions.join(', ')}).`
        );
      }
      // Out-of-order check when jumping forward without an explicit allowed_transition
      if (currentStage && stageList.length > 0) {
        const prevIdx = stageList.indexOf(currentStage);
        const curIdx = stageList.indexOf(envelope.stage);
        if (prevIdx >= 0 && curIdx >= 0 && curIdx < prevIdx) {
          const prevContract = contractMap.get(currentStage);
          if (!prevContract?.allowed_transitions.includes(envelope.stage)) {
            errors.push(`Out-of-order stage regression: "${currentStage}" -> "${envelope.stage}".`);
          }
        }
      }
      // Check mandatory verification evidence for builders & testers reporting PASS
      if (
        envelope.envelope_type === 'result' &&
        envelope.result_status === 'PASS' &&
        agentBlueprint &&
        ['builder', 'tester'].includes(agentBlueprint.role_type)
      ) {
        if (!Array.isArray(envelope.verification_evidence) || envelope.verification_evidence.length === 0) {
          errors.push(
            `${agentBlueprint.id} reported PASS without mandatory observed verification_evidence (command + exit_code).`
          );
        } else if (envelope.verification_evidence.some((e) => e.exit_code !== 0)) {
          errors.push(`${agentBlueprint.id} reported PASS while verification_evidence contains a non-zero exit_code.`);
        }
      }
      // Check mandatory HITL approval when stage requires human sign-off to proceed
      if (stageContract.hitl_required && nextStage && nextStage !== envelope.stage) {
        const aprRes = verifyHumanApproval({
          approvalRecord,
          expectedTaskId: envelope.task_id,
          expectedWorkflowId: envelope.workflow_id,
          expectedAction: stageContract.required_approval_type || undefined,
          expectedCommitOrMigration: envelope.commit_sha,
          ...approvalCheckOptions,
        });
        if (!aprRes.valid) {
          errors.push(...aprRes.errors);
        }
      }
    }
  }

  // 6. Post-handoff write-path enforcement
  const pathCheck = verifyChangedPaths({
    agentBlueprint,
    changedEntries,
    workspaceRoot,
    appliedMigrations,
    caseInsensitive,
  });
  errors.push(...pathCheck.errors);

  return {
    valid: errors.length === 0,
    enforcement_layer: 'post-handoff-verification',
    errors,
  };
}

// CLI mode: node tools/runtime/verify-handoff.mjs --payload <json-file>
const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMainModule) {
  const idx = process.argv.indexOf('--payload');
  if (idx < 0 || !process.argv[idx + 1]) {
    console.log('Usage: node tools/runtime/verify-handoff.mjs --payload <handoff-bundle.json>');
    process.exit(0);
  }
  const bundle = JSON.parse(fs.readFileSync(path.resolve(process.argv[idx + 1]), 'utf8'));
  const result = verifyHandoff(bundle);
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.valid ? 0 : 1);
}
