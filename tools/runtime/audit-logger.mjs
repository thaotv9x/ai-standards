#!/usr/bin/env node
/**
 * AI-Standards Redacted, Hash-Chained JSONL Audit Logger
 *
 * Zero-dependency Node.js (18+) structured execution audit logger.
 *
 * Capabilities:
 * - Redacts secrets (AWS keys, GitHub PATs, OpenAI/Slack tokens, Bearer/JWT tokens, DB URI credentials,
 *   passwords, private keys) and PII (emails, SSNs, PANs, phones) across ALL unconstrained string fields
 *   (`summary`, `model_id`, etc.) before hashing and persistence.
 * - Validates every record against `schemas/audit-record.schema.json` before appending.
 * - Uses atomic lockfile coordination (`wx` with `{ pid, created_at_ms }`) with safe dead-PID stale-lock
 *   recovery (never steals locks from a live writer).
 * - Maintains SHA-256 hash chaining (`previous_record_hash` -> `record_hash`) and supports external
 *   anchor checkpoints (`expectedCount`, `expectedHeadHash`) to detect tail truncation and full log replacement.
 *
 * IMPORTANT SECURITY DISCLOSURES:
 * 1. Regex-based redaction is defense-in-depth and CANNOT guarantee detection of arbitrary unstructured
 *    secrets or non-standard PII formats; callers must avoid passing sensitive raw data into audit fields.
 * 2. A local SHA-256 hash chain provides TAMPER EVIDENCE only, NOT WORM immutability. Without an
 *    externally stored anchor checkpoint (`expectedHeadHash` + `expectedCount`), tail truncation or
 *    complete rewrite from genesis cannot be detected locally. External WORM storage remains a
 *    production deployment prerequisite.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSchema } from './verify-handoff.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

export const GENESIS_HASH = '0'.repeat(64);

const IMMUTABLE_SCHEMA_ID_FIELDS = new Set([
  'audit_record_id',
  'task_id',
  'workflow_id',
  'agent_id',
  'stage',
  'model_tier',
  'timestamp_utc',
  'commit_sha',
  'result_status',
  'approval_decision_id',
  'previous_record_hash',
  'record_hash',
]);

let cachedAuditSchema = null;
function getAuditSchema() {
  if (!cachedAuditSchema) {
    cachedAuditSchema = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'schemas', 'audit-record.schema.json'), 'utf8')
    );
  }
  return cachedAuditSchema;
}

/**
 * Defense-in-depth scrubbing of raw secrets and common PII patterns from strings.
 * Note: Regex redaction cannot guarantee 100% detection of arbitrary unstructured secrets.
 */
export function redactSensitiveString(str) {
  if (typeof str !== 'string') return str;
  let out = str;
  // Private key blocks
  out = out.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[REDACTED_SECRET]');
  // AWS access key IDs
  out = out.replace(/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, '[REDACTED_SECRET]');
  // GitHub PATs / fine-grained tokens / Slack tokens / generic sk- keys
  out = out.replace(/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g, '[REDACTED_SECRET]');
  out = out.replace(/\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, '[REDACTED_SECRET]');
  out = out.replace(/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, '[REDACTED_SECRET]');
  out = out.replace(/\bsk-[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_SECRET]');
  // Database/service URI credentials (scheme://user:pass@host)
  out = out.replace(/\b([a-z][a-z0-9+.-]*:\/\/[^:\s/@]+:)([^@\s/]+)(@)/gi, '$1[REDACTED_SECRET]$3');
  // JWTs (header.payload.signature)
  out = out.replace(/\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_SECRET]');
  // Bearer tokens
  out = out.replace(/Bearer\s+[A-Za-z0-9._~+/=-]{12,}/gi, 'Bearer [REDACTED_SECRET]');
  // Key-value secrets (password=, api_key=, secret=, token=)
  out = out.replace(
    /\b(password|passwd|secret|api[_-]?key|access[_-]?token|private[_-]?key)\s*([:=])\s*("[^"]*"|'[^']*'|[^\s,;]+)/gi,
    '$1$2[REDACTED_SECRET]'
  );
  // PII: Email addresses
  out = out.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_PII]');
  // PII: US SSN (123-45-6789)
  out = out.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_PII]');
  // PII: 16-digit payment card numbers (grouped or continuous)
  out = out.replace(/\b(?:\d{4}[-\s]?){3}\d{4}\b/g, '[REDACTED_PII]');
  // PII: Phone numbers (+1-555-123-4567 or (555) 123-4567)
  out = out.replace(/(?:\+\d{1,3}[-\s]?)?(?:\(\d{3}\)|\b\d{3})[-\s]\d{3}[-\s]\d{4}\b/g, '[REDACTED_PII]');
  return out;
}

/**
 * Recursively redacts every unconstrained string field in an audit record (including `summary`
 * and `model_id`) while leaving strict schema-constrained identifiers untouched.
 */
export function redactRecord(record) {
  const clone = JSON.parse(JSON.stringify(record));
  for (const [k, v] of Object.entries(clone)) {
    if (IMMUTABLE_SCHEMA_ID_FIELDS.has(k)) continue;
    if (typeof v === 'string') {
      clone[k] = redactSensitiveString(v);
    } else if (Array.isArray(v)) {
      clone[k] = v.map((item) => (typeof item === 'string' ? redactSensitiveString(item) : item));
    }
  }
  return clone;
}

function canonicalJson(obj) {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return `[${obj.map(canonicalJson).join(',')}]`;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

export function computeRecordHash(recordWithoutRecordHash) {
  const copy = { ...recordWithoutRecordHash };
  delete copy.record_hash;
  return crypto.createHash('sha256').update(canonicalJson(copy)).digest('hex');
}

function sleepSync(ms) {
  const buf = new SharedArrayBuffer(4);
  const arr = new Int32Array(buf);
  Atomics.wait(arr, 0, 0, ms);
}

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    // EPERM means process exists (owned by another user); ESRCH means process does not exist
    return err.code === 'EPERM';
  }
}

/**
 * Safe cross-process file lock with dead-PID stale-lock recovery.
 * NEVER steals a lock held by a live process; recovers a stale lock ONLY when both
 * lock age >= `staleLockTtlMs` AND the recorded PID is confirmed dead (`ESRCH`).
 */
function withFileLock(logPath, fn, { maxWaitMs = 4000, staleLockTtlMs = 15000 } = {}) {
  const lockPath = `${logPath}.lock`;
  const start = Date.now();
  fs.mkdirSync(path.dirname(path.resolve(logPath)), { recursive: true });

  while (true) {
    try {
      const fd = fs.openSync(lockPath, 'wx');
      try {
        const meta = JSON.stringify({ pid: process.pid, created_at_ms: Date.now() });
        fs.writeFileSync(fd, meta, 'utf8');
        fs.fsyncSync(fd);
        return fn();
      } finally {
        fs.closeSync(fd);
        try {
          fs.unlinkSync(lockPath);
        } catch {
          // ignore cleanup race
        }
      }
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;

      // Inspect lockfile safely for stale dead-PID crash recovery
      try {
        const stat = fs.statSync(lockPath);
        const ageMs = Date.now() - stat.mtimeMs;
        if (ageMs >= staleLockTtlMs) {
          let holderPid = null;
          try {
            const parsed = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
            holderPid = parsed.pid;
          } catch {
            // Empty/corrupt lockfile left by mid-write crash — recoverable only after TTL
            holderPid = null;
          }
          if (holderPid === null || !isProcessAlive(holderPid)) {
            // Atomically move stale lock aside before deleting so concurrent waiters cannot delete a fresh lock
            const tomb = `${lockPath}.stale.${process.pid}.${Date.now()}`;
            try {
              fs.renameSync(lockPath, tomb);
              fs.unlinkSync(tomb);
              continue; // Retry exclusive acquisition cleanly
            } catch {
              // Another process already recovered or replaced it
            }
          }
        }
      } catch {
        // Lock disappeared between EEXIST and stat — retry immediately
      }

      if (Date.now() - start > maxWaitMs) {
        throw new Error(`Timed out acquiring audit log lock: ${lockPath}`);
      }
      sleepSync(10);
    }
  }
}

/**
 * Redacts, hash-chains, schema-validates, and appends a single audit record to a JSONL file.
 */
export function appendAuditRecord(logPath, rawInput, lockOptions = {}) {
  return withFileLock(
    logPath,
    () => {
      let previousHash = GENESIS_HASH;
      if (fs.existsSync(logPath)) {
        const existing = fs.readFileSync(logPath, 'utf8').trim();
        if (existing.length > 0) {
          const lines = existing.split(/\r?\n/);
          const lastRec = JSON.parse(lines[lines.length - 1]);
          previousHash = lastRec.record_hash;
        }
      }

      const sanitized = redactRecord({
        ...rawInput,
        timestamp_utc: rawInput.timestamp_utc || new Date().toISOString(),
        previous_record_hash: previousHash,
      });
      const recordHash = computeRecordHash(sanitized);
      const completeRecord = { ...sanitized, record_hash: recordHash };

      const errs = validateSchema(completeRecord, getAuditSchema(), completeRecord.audit_record_id || 'audit_record');
      if (errs.length > 0) {
        throw new Error(`Invalid audit record rejected:\n  - ${errs.join('\n  - ')}`);
      }

      fs.appendFileSync(logPath, `${JSON.stringify(completeRecord)}\n`, 'utf8');
      return completeRecord;
    },
    lockOptions
  );
}

/**
 * Writes an external anchor checkpoint (`count` + `head_hash`) for detecting tail truncation
 * and complete log replacement when stored outside the Agent's writable scope.
 */
export function writeAnchorCheckpoint(logPath, checkpointPath) {
  const verified = verifyAuditChain(logPath);
  if (!verified.valid) {
    throw new Error(`Cannot anchor invalid audit log: ${verified.errors.join('; ')}`);
  }
  const anchor = {
    schema_version: '1.0.0',
    count: verified.count,
    head_hash: verified.head_hash,
    anchored_at_utc: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(path.resolve(checkpointPath)), { recursive: true });
  fs.writeFileSync(checkpointPath, `${JSON.stringify(anchor, null, 2)}\n`, 'utf8');
  return anchor;
}

/**
 * Verifies every record's schema, genesis link, previous_record_hash continuity, SHA-256 record_hash,
 * and optional external anchor checkpoint (`expectedCount`, `expectedHeadHash`) to detect tail truncation
 * or complete log replacement.
 */
export function verifyAuditChain(logPath, expectedCountOrOpts = null) {
  const opts =
    typeof expectedCountOrOpts === 'number'
      ? { expectedCount: expectedCountOrOpts }
      : expectedCountOrOpts || {};
  const expectedCount = opts.expectedCount ?? null;
  const expectedHeadHash = opts.expectedHeadHash ?? null;

  const errors = [];
  if (!fs.existsSync(logPath)) {
    return { valid: false, count: 0, head_hash: null, errors: [`Audit log not found: ${logPath}`] };
  }

  const raw = fs.readFileSync(logPath, 'utf8').trim();
  if (!raw) {
    if (expectedCount !== null && expectedCount > 0) {
      errors.push(`Audit log is empty; expected ${expectedCount} record(s) (possible complete truncation).`);
    }
    if (expectedHeadHash !== null && expectedHeadHash !== GENESIS_HASH) {
      errors.push(`Audit log is empty; does not match external anchor head_hash ${expectedHeadHash.slice(0, 12)}...`);
    }
    return { valid: errors.length === 0, count: 0, head_hash: GENESIS_HASH, errors };
  }

  const lines = raw.split(/\r?\n/);
  const schema = getAuditSchema();
  let expectedPrevHash = GENESIS_HASH;
  let lastValidHash = GENESIS_HASH;

  for (let i = 0; i < lines.length; i++) {
    let rec;
    try {
      rec = JSON.parse(lines[i]);
    } catch (err) {
      errors.push(`Line ${i + 1}: malformed JSON (${err.message})`);
      continue;
    }

    const schemaErrs = validateSchema(rec, schema, `line[${i + 1}]`);
    errors.push(...schemaErrs);

    if (rec.previous_record_hash !== expectedPrevHash) {
      errors.push(
        `Line ${i + 1} (${rec.audit_record_id}): previous_record_hash mismatch (expected ${expectedPrevHash.slice(0, 12)}..., got ${String(rec.previous_record_hash).slice(0, 12)}...) — possible deletion, reordering, or chain break.`
      );
    }

    const recomputed = computeRecordHash(rec);
    if (rec.record_hash !== recomputed) {
      errors.push(
        `Line ${i + 1} (${rec.audit_record_id}): record_hash mismatch — record payload was modified after logging.`
      );
    }

    expectedPrevHash = rec.record_hash;
    lastValidHash = rec.record_hash;
  }

  if (expectedCount !== null && lines.length !== expectedCount) {
    errors.push(
      `Record count mismatch vs external anchor: found ${lines.length}, expected ${expectedCount} (possible tail truncation or insertion).`
    );
  }
  if (expectedHeadHash !== null && lastValidHash !== expectedHeadHash) {
    errors.push(
      `Head hash mismatch vs external anchor: found ${String(lastValidHash).slice(0, 12)}..., expected ${expectedHeadHash.slice(0, 12)}... (possible tail truncation or full log replacement).`
    );
  }

  return {
    valid: errors.length === 0,
    count: lines.length,
    head_hash: lastValidHash,
    anchored: expectedCount !== null || expectedHeadHash !== null,
    tamper_evidence_scope:
      'local-sha256-hash-chain (tamper-evident only; requires external anchor for tail-truncation/rewrite detection and external WORM storage for true immutability)',
    errors,
  };
}

// CLI mode: node tools/runtime/audit-logger.mjs --verify <log.jsonl> [--expected-count N] [--expected-head-hash SHA256]
const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMainModule) {
  const idx = process.argv.indexOf('--verify');
  if (idx < 0 || !process.argv[idx + 1]) {
    console.log(
      'Usage: node tools/runtime/audit-logger.mjs --verify <audit.jsonl> [--expected-count N] [--expected-head-hash SHA256]'
    );
    process.exit(0);
  }
  const cntIdx = process.argv.indexOf('--expected-count');
  const hashIdx = process.argv.indexOf('--expected-head-hash');
  const res = verifyAuditChain(path.resolve(process.argv[idx + 1]), {
    expectedCount: cntIdx >= 0 ? Number(process.argv[cntIdx + 1]) : null,
    expectedHeadHash: hashIdx >= 0 ? process.argv[hashIdx + 1] : null,
  });
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.valid ? 0 : 1);
}
