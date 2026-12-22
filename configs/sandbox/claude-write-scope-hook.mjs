#!/usr/bin/env node
/**
 * OPT-IN Reference Claude Code PreToolUse Write-Scope Hook
 *
 * Pre-execution file-write guard companion to `tools/runtime/verify-handoff.mjs`.
 * NOT installed automatically; must be explicitly wired into consumer `.claude/settings.json`
 * by a human maintainer.
 *
 * CRITICAL SCOPE LIMITATION — BASH & PROCESS EXECUTION BYPASS:
 * This hook inspects ONLY Claude Code file-edit tools (`Write`, `Edit`, `MultiEdit`,
 * `NotebookEdit`). It DOES NOT inspect or restrict `Bash` or other shell/process execution
 * tools (`tool_name === "Bash"` exits 0 unconditionally). Therefore:
 * - This hook ALONE does NOT prevent arbitrary filesystem writes when `Bash` is enabled.
 * - For read-only agents (`AGT-001`, `AGT-006`, `AGT-008`), `Bash` MUST be blocked via
 *   `disallowedTools` in `.claude/agents/*.md`.
 * - For scoped builders/testers (`AGT-003..005`, `AGT-007`) that require `Bash`, preventing
 *   out-of-scope or secret-file access REQUIRES OS/container filesystem isolation
 *   (`configs/sandbox/devcontainer.sandbox.json` + `stage-clean-workspace.mjs`) and post-handoff
 *   diff verification (`tools/runtime/verify-handoff.mjs`).
 *
 * Fails CLOSED (exit 2 = block tool call in Claude Code hooks) whenever:
 * - `AI_STANDARDS_ALLOWED_WRITE_PATHS` is unset or empty (e.g., read-only AGT-001/006/008)
 * - Target file path contains path traversal (`..`), absolute escape outside workspace, or symlinks
 * - Target file touches protected credential/governance paths (parity with `verify-handoff.mjs`)
 * - Target file does not match any glob in `AI_STANDARDS_ALLOWED_WRITE_PATHS`
 */

import fs from 'node:fs';
import path from 'node:path';

const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);

// Maintained in parity with PROTECTED_PATH_PATTERNS in tools/runtime/verify-handoff.mjs
const PROTECTED_PATTERNS = [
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
  '**/.ssh/**',
  '**/.aws/**',
  '**/.azure/**',
  '**/.kube/**',
  '**/credentials',
  '**/credentials.*',
];

function toPosix(p) {
  return String(p).replace(/\\/g, '/');
}

function globToRegExp(globPattern, caseInsensitive = process.platform === 'win32') {
  const posix = toPosix(globPattern).replace(/^\/+/, '');
  let re = '^';
  let i = 0;
  while (i < posix.length) {
    if (posix[i] === '*' && posix[i + 1] === '*') {
      if (posix[i + 2] === '/') {
        re += '(?:.+/)?';
        i += 3;
      } else {
        re += '.*';
        i += 2;
      }
    } else if (posix[i] === '*') {
      re += '[^/]*';
      i += 1;
    } else if (posix[i] === '?') {
      re += '[^/]';
      i += 1;
    } else {
      re += posix[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  re += '$';
  return new RegExp(re, caseInsensitive ? 'i' : '');
}

function matchesAny(relPath, patterns) {
  const clean = toPosix(relPath).replace(/^\/+/, '');
  return patterns.some((pat) => globToRegExp(pat).test(clean));
}

function block(reason) {
  process.stderr.write(`[AI-Standards PreToolUse Hook BLOCKED] ${reason}\n`);
  process.exit(2);
}

let raw = '';
for await (const chunk of process.stdin) raw += chunk;

let event;
try {
  if (!raw || !raw.trim()) {
    block('Empty hook JSON payload (fail-closed).');
  }
  event = JSON.parse(raw);
  if (!event || typeof event !== 'object' || Array.isArray(event)) {
    block('Hook payload must be a JSON object (fail-closed).');
  }
} catch {
  block('Malformed hook JSON payload (fail-closed).');
}

const toolName = event.tool_name;
if (typeof toolName !== 'string' || toolName.trim() === '') {
  block('Missing tool_name in hook payload (fail-closed).');
}

// Only file-edit tools are guarded here; Bash/process tools require OS/container isolation.
if (!WRITE_TOOLS.has(toolName)) {
  process.exit(0);
}

const workspaceRoot = path.resolve(process.env.AI_STANDARDS_WORKSPACE_ROOT || process.cwd());
const rawTarget = event.tool_input?.file_path || event.tool_input?.notebook_path || '';
if (typeof rawTarget !== 'string' || !rawTarget.trim() || rawTarget.includes('\0')) {
  block('Missing or unsafe file_path in write tool input (fail-closed).');
}

const resolvedTarget = path.isAbsolute(rawTarget)
  ? path.resolve(rawTarget)
  : path.resolve(workspaceRoot, rawTarget);
const rel = path.relative(workspaceRoot, resolvedTarget);
if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
  block(`Target "${rawTarget}" resolves outside workspace root "${workspaceRoot}".`);
}

// Fail closed on symlinks inside workspace path
let cursor = workspaceRoot;
for (const seg of toPosix(rel).split('/')) {
  cursor = path.join(cursor, seg);
  if (fs.existsSync(cursor) && fs.lstatSync(cursor).isSymbolicLink()) {
    block(`Symlink rejected at "${toPosix(path.relative(workspaceRoot, cursor))}".`);
  }
}

const normRel = toPosix(rel);
if (matchesAny(normRel, PROTECTED_PATTERNS)) {
  block(`Protected path "${normRel}" cannot be modified by AI Agents.`);
}

const allowedRaw = (process.env.AI_STANDARDS_ALLOWED_WRITE_PATHS || '').trim();
if (!allowedRaw) {
  block('AI_STANDARDS_ALLOWED_WRITE_PATHS is empty/unset (read-only / fail-closed).');
}
const allowedGlobs = allowedRaw
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

if (!matchesAny(normRel, allowedGlobs)) {
  block(`Path "${normRel}" is outside AI_STANDARDS_ALLOWED_WRITE_PATHS [${allowedGlobs.join(', ')}].`);
}

process.exit(0);
