#!/usr/bin/env node
/**
 * AI-Standards Cryptographic HITL Approval Authority & Durable Replay/Revocation Ledger
 *
 * Zero-dependency Node.js (18+) implementation using native `node:crypto` Ed25519 signatures
 * and OS-kernel atomic exclusive-create (`O_CREAT | O_EXCL` via `fs.openSync(..., 'wx')`)
 * per-decision claim files for cross-process, crash-safe replay prevention on Windows & POSIX.
 *
 * SECURITY ARCHITECTURE & DEPLOYMENT BOUNDARY:
 * - Private Ed25519 signing keys MUST reside strictly OUTSIDE the Agent workspace and outside
 *   any environment/context accessible to autonomous Agents.
 * - `verifyAndConsumeApproval()` verifies:
 *     1. Schema conformance (`schemas/approval-record.schema.json`, strict `additionalProperties: false`).
 *     2. Explicit trusted key registry lookup (`signing_key_id` active, issuer_type & issued_by allowlisted).
 *     3. Real Ed25519 cryptographic signature over the deterministic canonical 12-field payload.
 *     4. Mandatory strict binding to ALL 6 caller-supplied expected context fields (fails closed if any omitted).
 *     5. Expiry & issuance window check at authorization time.
 *     6. Persistent revocation check against `<ledgerDir>/revoked.json` (fails closed on state corruption).
 *     7. Atomic cross-process check-and-consume via `<ledgerDir>/consumed/<decision_id>.claim.json` (`'wx'`),
 *        surviving process crashes without permitting replay.
 * - Production integration note: This module implements the cryptographic verification boundary and
 *   durable local ledger; integrating with an organization's external IdP/HSM/KMS approval service
 *   remains a deployment-time operational prerequisite.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

export const CANONICAL_APPROVAL_FIELDS = [
  'action',
  'commit_or_migration',
  'decision_id',
  'environment',
  'expires_at',
  'issued_at',
  'issued_by',
  'issuer_type',
  'signing_key_id',
  'target',
  'task_id',
  'workflow_id',
];

const REQUIRED_EXPECTED_CONTEXT_FIELDS = [
  'task_id',
  'workflow_id',
  'action',
  'target',
  'commit_or_migration',
  'environment',
];

const ALLOWED_ENVIRONMENTS = new Set(['local', 'ci', 'staging', 'production']);
const ALLOWED_ISSUER_TYPES = new Set(['human-controller', 'github-codeowners']);
const ALLOWED_ACTIONS = new Set([
  'design-sign-off',
  'scope-sign-off',
  'production-ddl',
  'security-waiver',
  'dependency-addition',
  'pr-merge',
  'release-go-no-go',
]);
const UTC_ISO_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z$/;

/**
 * Generates an Ed25519 keypair (for external human-controller setup or test fixtures).
 * Private keys MUST NEVER be stored inside Agent workspaces.
 */
export function generateApprovalKeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  return {
    publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
  };
}

/**
 * Produces the deterministic canonical UTF-8 JSON payload covering all 12 bound fields.
 */
export function buildCanonicalApprovalPayload(record) {
  const ordered = {};
  for (const key of CANONICAL_APPROVAL_FIELDS) {
    if (typeof record?.[key] !== 'string' || record[key].trim() === '') {
      throw new Error(`Cannot canonicalize approval: missing or non-string field "${key}".`);
    }
    ordered[key] = record[key];
  }
  return JSON.stringify(ordered);
}

/**
 * External human-controller signing helper (Ed25519).
 */
export function signApprovalRecord(payload, { privateKeyPem, signingKeyId }) {
  if (!privateKeyPem) throw new Error('privateKeyPem is required to sign an approval record.');
  const withKey = {
    ...payload,
    signing_key_id: signingKeyId || payload.signing_key_id,
  };
  const canonical = buildCanonicalApprovalPayload(withKey);
  const sig = crypto.sign(null, Buffer.from(canonical, 'utf8'), privateKeyPem).toString('base64');
  return {
    ...withKey,
    signature_algorithm: 'ed25519',
    signature_base64: sig,
  };
}

function validateApprovalRecordStructure(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return ['Approval record must be a JSON object.'];
  }

  const allowedKeys = new Set([...CANONICAL_APPROVAL_FIELDS, 'signature_algorithm', 'signature_base64']);
  for (const k of Object.keys(record)) {
    if (!allowedKeys.has(k)) {
      errors.push(`Unexpected property "${k}" in approval record (additionalProperties=false).`);
    }
  }
  for (const k of allowedKeys) {
    if (typeof record[k] !== 'string' || record[k].trim() === '') {
      errors.push(`Missing or empty required approval field "${k}".`);
    }
  }
  if (errors.length > 0) return errors;

  if (!/^APR-[A-Z0-9-]+$/.test(record.decision_id)) {
    errors.push(`Invalid decision_id format "${record.decision_id}".`);
  }
  if (/^AGT-/.test(record.issued_by) || !/^[A-Za-z0-9._@-]{2,120}$/.test(record.issued_by)) {
    errors.push(`Invalid or prohibited agent issued_by "${record.issued_by}".`);
  }
  if (!ALLOWED_ISSUER_TYPES.has(record.issuer_type)) {
    errors.push(`Untrusted issuer_type "${record.issuer_type}".`);
  }
  if (!/^TSK-[A-Z0-9-]+$/.test(record.task_id)) {
    errors.push(`Invalid task_id format "${record.task_id}".`);
  }
  if (!/^WF-[0-9]{3}$/.test(record.workflow_id)) {
    errors.push(`Invalid workflow_id format "${record.workflow_id}".`);
  }
  if (!ALLOWED_ACTIONS.has(record.action)) {
    errors.push(`Invalid approval action "${record.action}".`);
  }
  if (!ALLOWED_ENVIRONMENTS.has(record.environment)) {
    errors.push(`Invalid approval environment "${record.environment}".`);
  }
  if (!UTC_ISO_RE.test(record.issued_at) || !UTC_ISO_RE.test(record.expires_at)) {
    errors.push('Approval issued_at and expires_at must be strict ISO-8601 UTC timestamps ending in Z.');
  }
  if (!/^KEY-[A-Z0-9-]+$/.test(record.signing_key_id)) {
    errors.push(`Invalid signing_key_id format "${record.signing_key_id}".`);
  }
  if (record.signature_algorithm !== 'ed25519') {
    errors.push(`Unsupported signature_algorithm "${record.signature_algorithm}"; only "ed25519" is accepted.`);
  }
  if (!/^[A-Za-z0-9+/]{64,256}={0,2}$/.test(record.signature_base64)) {
    errors.push('Malformed signature_base64.');
  }

  return errors;
}

/**
 * Initializes a durable local approval ledger directory (`consumed/` + `revoked.json`).
 */
export function initApprovalLedger(ledgerDir) {
  const root = path.resolve(ledgerDir);
  fs.mkdirSync(path.join(root, 'consumed'), { recursive: true });
  const revokedPath = path.join(root, 'revoked.json');
  if (!fs.existsSync(revokedPath)) {
    const initial = {
      schema_version: '1.0.0',
      revoked_decisions: [],
      revoked_keys: [],
    };
    fs.writeFileSync(revokedPath, `${JSON.stringify(initial, null, 2)}\n`, 'utf8');
  }
  return root;
}

/**
 * Reads and strictly validates persistent revocation state. Fails closed on ANY corruption.
 */
function readRevocationStateStrict(ledgerDir) {
  const revokedPath = path.join(path.resolve(ledgerDir), 'revoked.json');
  if (!fs.existsSync(revokedPath)) {
    return {
      ok: false,
      error: `Persistent revocation state missing at "${revokedPath}" (fail-closed).`,
    };
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(revokedPath, 'utf8'));
  } catch (err) {
    return {
      ok: false,
      error: `Corrupted revocation state JSON at "${revokedPath}" (fail-closed): ${err.message}`,
    };
  }
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    parsed.schema_version !== '1.0.0' ||
    !Array.isArray(parsed.revoked_decisions) ||
    !Array.isArray(parsed.revoked_keys) ||
    parsed.revoked_decisions.some((x) => typeof x !== 'string') ||
    parsed.revoked_keys.some((x) => typeof x !== 'string')
  ) {
    return {
      ok: false,
      error: `Corrupted revocation state structure at "${revokedPath}" (fail-closed).`,
    };
  }
  return {
    ok: true,
    revokedDecisions: new Set(parsed.revoked_decisions),
    revokedKeys: new Set(parsed.revoked_keys),
  };
}

function updateRevocationFileAtomic(ledgerDir, mutator) {
  const root = initApprovalLedger(ledgerDir);
  const revokedPath = path.join(root, 'revoked.json');
  const lockPath = path.join(root, 'revoked.lock');
  const start = Date.now();

  while (true) {
    try {
      const fd = fs.openSync(lockPath, 'wx');
      try {
        const stateRes = readRevocationStateStrict(root);
        if (!stateRes.ok) throw new Error(stateRes.error);
        const doc = {
          schema_version: '1.0.0',
          revoked_decisions: [...stateRes.revokedDecisions],
          revoked_keys: [...stateRes.revokedKeys],
        };
        mutator(doc);
        const tmpPath = path.join(root, `revoked.${process.pid}.${Date.now()}.tmp`);
        const tmpFd = fs.openSync(tmpPath, 'w');
        try {
          fs.writeFileSync(tmpFd, `${JSON.stringify(doc, null, 2)}\n`, 'utf8');
          fs.fsyncSync(tmpFd);
        } finally {
          fs.closeSync(tmpFd);
        }
        fs.renameSync(tmpPath, revokedPath);
        return doc;
      } finally {
        fs.closeSync(fd);
        try {
          fs.unlinkSync(lockPath);
        } catch {
          // ignore
        }
      }
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      if (Date.now() - start > 3000) throw new Error('Timed out acquiring revocation ledger lock.');
      const buf = new SharedArrayBuffer(4);
      Atomics.wait(new Int32Array(buf), 0, 0, 10);
    }
  }
}

export function revokeDecision(ledgerDir, decisionId) {
  return updateRevocationFileAtomic(ledgerDir, (doc) => {
    if (!doc.revoked_decisions.includes(decisionId)) doc.revoked_decisions.push(decisionId);
  });
}

export function revokeSigningKey(ledgerDir, signingKeyId) {
  return updateRevocationFileAtomic(ledgerDir, (doc) => {
    if (!doc.revoked_keys.includes(signingKeyId)) doc.revoked_keys.push(signingKeyId);
  });
}

/**
 * Cryptographically verifies an externally-signed Ed25519 Human Approval record,
 * enforces strict mandatory 6-field execution context binding, checks expiry and
 * persistent revocation, and atomically consumes `decision_id` across processes.
 *
 * Fails CLOSED on any missing expected context, missing/untrusted key, bad signature,
 * corrupted ledger, revocation, expiry, or concurrent/prior consumption.
 */
export function verifyAndConsumeApproval({
  approvalRecord,
  expectedContext,
  trustedKeyRegistry,
  ledgerDir,
  nowUtc = new Date().toISOString(),
  consume = true,
}) {
  const errors = [];

  // 1. Validate mandatory trusted caller-supplied execution context (NEVER skip omitted fields)
  if (!expectedContext || typeof expectedContext !== 'object') {
    return { valid: false, errors: ['Missing mandatory expectedContext (fail-closed).'] };
  }
  for (const field of REQUIRED_EXPECTED_CONTEXT_FIELDS) {
    if (typeof expectedContext[field] !== 'string' || expectedContext[field].trim() === '') {
      errors.push(`Missing mandatory expectedContext.${field} binding parameter (fail-closed).`);
    }
  }
  if (expectedContext.environment && !ALLOWED_ENVIRONMENTS.has(expectedContext.environment)) {
    errors.push(`Invalid expectedContext.environment "${expectedContext.environment}".`);
  }
  if (errors.length > 0) return { valid: false, errors };

  // 2. Validate structural schema of approvalRecord
  if (!approvalRecord || typeof approvalRecord !== 'object') {
    return { valid: false, errors: ['Missing required signed human approval record.'] };
  }
  errors.push(...validateApprovalRecordStructure(approvalRecord));
  if (errors.length > 0) return { valid: false, errors };

  // 3. Validate trusted key registry (explicit allowlist; private keys never here)
  if (!trustedKeyRegistry || typeof trustedKeyRegistry !== 'object') {
    return { valid: false, errors: ['Missing trustedKeyRegistry (fail-closed).'] };
  }
  const keyEntry = trustedKeyRegistry[approvalRecord.signing_key_id];
  if (!keyEntry || typeof keyEntry !== 'object') {
    return {
      valid: false,
      errors: [`Unknown signing_key_id "${approvalRecord.signing_key_id}" rejected (fail-closed).`],
    };
  }
  if (keyEntry.status !== 'active') {
    return {
      valid: false,
      errors: [`Signing key "${approvalRecord.signing_key_id}" is not active (status="${keyEntry.status}").`],
    };
  }
  if (!keyEntry.public_key_pem || typeof keyEntry.public_key_pem !== 'string') {
    return {
      valid: false,
      errors: [`Signing key "${approvalRecord.signing_key_id}" missing public_key_pem (fail-closed).`],
    };
  }
  if (
    !Array.isArray(keyEntry.allowed_issuer_types) ||
    !keyEntry.allowed_issuer_types.includes(approvalRecord.issuer_type)
  ) {
    return {
      valid: false,
      errors: [
        `Issuer type "${approvalRecord.issuer_type}" is not authorized for signing key "${approvalRecord.signing_key_id}".`,
      ],
    };
  }
  if (
    Array.isArray(keyEntry.allowed_issuers) &&
    keyEntry.allowed_issuers.length > 0 &&
    !keyEntry.allowed_issuers.includes(approvalRecord.issued_by)
  ) {
    return {
      valid: false,
      errors: [
        `Issuer "${approvalRecord.issued_by}" is not allowlisted for signing key "${approvalRecord.signing_key_id}".`,
      ],
    };
  }

  // 4. Verify persistent ledger directory and revocation state BEFORE signature consumption (fail-closed on corruption)
  if (!ledgerDir || typeof ledgerDir !== 'string' || !fs.existsSync(ledgerDir)) {
    return {
      valid: false,
      errors: ['Missing or inaccessible persistent approval ledgerDir (fail-closed; ephemeral Sets are prohibited).'],
    };
  }
  const consumedDir = path.join(path.resolve(ledgerDir), 'consumed');
  if (!fs.existsSync(consumedDir) || !fs.lstatSync(consumedDir).isDirectory()) {
    return {
      valid: false,
      errors: [`Corrupted approval ledger: missing consumed/ directory at "${consumedDir}" (fail-closed).`],
    };
  }
  const revState = readRevocationStateStrict(ledgerDir);
  if (!revState.ok) {
    return { valid: false, errors: [revState.error] };
  }
  if (revState.revokedKeys.has(approvalRecord.signing_key_id)) {
    return {
      valid: false,
      errors: [`Signing key "${approvalRecord.signing_key_id}" has been revoked in persistent ledger.`],
    };
  }
  if (revState.revokedDecisions.has(approvalRecord.decision_id)) {
    return {
      valid: false,
      errors: [`Approval decision "${approvalRecord.decision_id}" has been revoked.`],
    };
  }

  // 5. Real cryptographic Ed25519 signature verification over canonical 12-field payload
  let sigValid = false;
  try {
    const canonical = buildCanonicalApprovalPayload(approvalRecord);
    const pubKeyObj = crypto.createPublicKey(keyEntry.public_key_pem);
    if (pubKeyObj.asymmetricKeyType !== 'ed25519') {
      return { valid: false, errors: ['Signing key is not an Ed25519 public key (fail-closed).'] };
    }
    const sigBuf = Buffer.from(approvalRecord.signature_base64, 'base64');
    sigValid = crypto.verify(null, Buffer.from(canonical, 'utf8'), pubKeyObj, sigBuf);
  } catch (err) {
    return { valid: false, errors: [`Cryptographic signature verification error (fail-closed): ${err.message}`] };
  }
  if (!sigValid) {
    return {
      valid: false,
      errors: ['Invalid Ed25519 signature: approval record is forged or payload was tampered after signing.'],
    };
  }

  // 6. Strict execution-context binding checks (all 6 fields mandatory)
  for (const field of REQUIRED_EXPECTED_CONTEXT_FIELDS) {
    if (approvalRecord[field] !== expectedContext[field]) {
      errors.push(
        `Approval ${field} mismatch: expected "${expectedContext[field]}", got "${approvalRecord[field]}".`
      );
    }
  }

  // 7. Strict expiry and timestamp validation
  const nowMs = Date.parse(nowUtc);
  const issuedMs = Date.parse(approvalRecord.issued_at);
  const expiresMs = Date.parse(approvalRecord.expires_at);
  if (Number.isNaN(nowMs) || Number.isNaN(issuedMs) || Number.isNaN(expiresMs)) {
    errors.push('Invalid UTC timestamp in approval verification.');
  } else {
    if (expiresMs <= issuedMs) {
      errors.push('Approval expires_at must be strictly after issued_at.');
    }
    if (nowMs > expiresMs) {
      errors.push(`Approval "${approvalRecord.decision_id}" expired at ${approvalRecord.expires_at}.`);
    }
    if (issuedMs > nowMs + 60_000) {
      errors.push(`Approval "${approvalRecord.decision_id}" issued_at (${approvalRecord.issued_at}) is in the future.`);
    }
  }

  if (errors.length > 0) return { valid: false, errors };

  // 8. Atomic cross-process check-and-consume (`O_CREAT | O_EXCL` via 'wx')
  // Any existing claim file — even a 0-byte or partially written file from a crashed process —
  // triggers EEXIST and fails CLOSED, preventing replay after crash or concurrent races.
  const claimPath = path.join(consumedDir, `${approvalRecord.decision_id}.claim.json`);
  if (!consume) {
    if (fs.existsSync(claimPath)) {
      return {
        valid: false,
        errors: [`Approval decision "${approvalRecord.decision_id}" has already been consumed.`],
      };
    }
    return { valid: true, consumed: false, claimPath, errors: [] };
  }

  let fd;
  try {
    fd = fs.openSync(claimPath, 'wx');
  } catch (err) {
    if (err.code === 'EEXIST') {
      return {
        valid: false,
        errors: [`Replay rejected: approval decision "${approvalRecord.decision_id}" was already consumed (or interrupted mid-consumption).`],
      };
    }
    return {
      valid: false,
      errors: [`Failed to atomically claim approval decision "${approvalRecord.decision_id}" (fail-closed): ${err.message}`],
    };
  }

  try {
    const claimRecord = {
      schema_version: '1.0.0',
      decision_id: approvalRecord.decision_id,
      signing_key_id: approvalRecord.signing_key_id,
      task_id: approvalRecord.task_id,
      workflow_id: approvalRecord.workflow_id,
      action: approvalRecord.action,
      target: approvalRecord.target,
      commit_or_migration: approvalRecord.commit_or_migration,
      environment: approvalRecord.environment,
      consumed_at_utc: nowUtc,
      consumer_pid: process.pid,
    };
    fs.writeFileSync(fd, `${JSON.stringify(claimRecord, null, 2)}\n`, 'utf8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }

  return {
    valid: true,
    consumed: true,
    claimPath,
    errors: [],
  };
}
