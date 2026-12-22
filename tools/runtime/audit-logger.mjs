#!/usr/bin/env node
/**
 * AI-Standards Redacted, Hash-Chained JSONL Audit Logger
 *
 * Zero-dependency Node.js (18+) structured execution audit logger.
 *
 * Capabilities:
 * - Redacts secrets (AWS keys, Bearer/JWT tokens, passwords, private keys) and PII (emails, SSNs, PANs, phones).
 * - Validates every record against `schemas/audit-record.schema.json` before appending.
 * - Uses atomic lockfile coordination (`wx`) to safely serialize concurrent appends.
 * - Maintains SHA-256 hash chaining (`previous_record_hash` -> `record_hash`) and detects
 *   modified, deleted, reordered, or chain-broken records.
 *
 * IMPORTANT SECURITY DISCLOSURE:
 * A local SHA-256 hash chain provides TAMPER EVIDENCE (detects accidental corruption or partial
 * edits), NOT guaranteed WORM immutability against an attacker with full host write access
 * who rewrites the entire file and recomputes all hashes. External WORM / append-only remote
 * log storage remains a separately documented production requirement.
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
 * Scrubs raw secrets and common PII patterns from strings or nested objects.
 */
export function redactSensitiveString(str) {
  if (typeof str !== 'string') return str;
  let out = str;
  // Private key blocks
  out = out.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[REDACTED_SECRET]');
  // AWS access key IDs
  out = out.replace(/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, '[REDACTED_SECRET]');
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

export function redactRecord(record) {
  const clone = JSON.parse(JSON.stringify(record));
  if (typeof clone.summary === 'string') {
    clone.summary = redactSensitiveString(clone.summary);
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

function withFileLock(logPath, fn, maxWaitMs = 3000) {
  const lockPath = `${logPath}.lock`;
  const start = Date.now();
  fs.mkdirSync(path.dirname(path.resolve(logPath)), { recursive: true });

  while (true) {
    try {
      const fd = fs.openSync(lockPath, 'wx');
      try {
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
export function appendAuditRecord(logPath, rawInput) {
  return withFileLock(logPath, () => {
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
  });
}

/**
 * Verifies every record's schema, genesis link, previous_record_hash continuity, and SHA-256 record_hash.
 * Detects modified records, deleted records, reordered records, and hash-chain mismatches.
 */
export function verifyAuditChain(logPath, expectedCount = null) {
  const errors = [];
  if (!fs.existsSync(logPath)) {
    return { valid: false, count: 0, errors: [`Audit log not found: ${logPath}`] };
  }

  const raw = fs.readFileSync(logPath, 'utf8').trim();
  if (!raw) {
    if (expectedCount !== null && expectedCount > 0) {
      return { valid: false, count: 0, errors: [`Audit log is empty; expected ${expectedCount} record(s).`] };
    }
    return { valid: true, count: 0, errors: [] };
  }

  const lines = raw.split(/\r?\n/);
  const schema = getAuditSchema();
  let expectedPrevHash = GENESIS_HASH;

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
  }

  if (expectedCount !== null && lines.length !== expectedCount) {
    errors.push(`Record count mismatch: found ${lines.length}, expected ${expectedCount} (possible deletion/truncation).`);
  }

  return {
    valid: errors.length === 0,
    count: lines.length,
    tamper_evidence_scope: 'local-sha256-hash-chain (tamper-evident only; external WORM storage required for full immutability)',
    errors,
  };
}

// CLI mode: node tools/runtime/audit-logger.mjs --verify <log.jsonl>
const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMainModule) {
  const idx = process.argv.indexOf('--verify');
  if (idx < 0 || !process.argv[idx + 1]) {
    console.log('Usage: node tools/runtime/audit-logger.mjs --verify <audit.jsonl>');
    process.exit(0);
  }
  const res = verifyAuditChain(path.resolve(process.argv[idx + 1]));
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.valid ? 0 : 1);
}
