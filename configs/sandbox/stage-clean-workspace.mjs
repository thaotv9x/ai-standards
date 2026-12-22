#!/usr/bin/env node
/**
 * AI-Standards Clean Sandboxed Workspace Stager
 *
 * Zero-dependency Node.js (18+) helper that constructs an isolated staging copy of a
 * repository for Docker/Devcontainer mounting (`AI_STANDARDS_STAGED_WORKSPACE`).
 *
 * WHY STAGING INSTEAD OF RAW BIND-MOUNTING `${localWorkspaceFolder}`:
 * - Standard Docker/Devcontainer `workspaceMount` exposes every file in the host workspace
 *   folder (including untracked `.env`, `.env.local`, `.env.production`, `*.pem`, `*.key`,
 *   private SSH keys, or credential dumps) to any process/Bash command inside the container.
 * - Custom JSON metadata keys are NOT enforced by Docker.
 * - Staging copies ONLY non-secret files into an isolated directory and strictly excludes
 *   classified secret files/directories AND skips all symlinks so host secret files
 *   physically DO NOT EXIST inside `/workspace` inside the container.
 *
 * Usage:
 *   node configs/sandbox/stage-clean-workspace.mjs --source <repo-dir> --dest <clean-staging-dir>
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);

export const EXCLUDED_DIR_NAMES = new Set([
  '.ssh',
  '.aws',
  '.azure',
  '.gcloud',
  '.kube',
  'node_modules',
  '.secrets',
]);

export const SECRET_FILE_PATTERNS = [
  /^\.env(?:\..+)?$/i,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /\.jks$/i,
  /^id_rsa(?:\.pub)?$/i,
  /^id_ed25519(?:\.pub)?$/i,
  /^credentials(?:\..+)?$/i,
  /^application-prod\.(?:ya?ml|properties)$/i,
  /^\.?npmrc$/i,
  /^\.?pypirc$/i,
  /^\.?netrc$/i,
  /^kubeconfig(?:\..+)?$/i,
];

export function isExcludedSecretFile(filename) {
  return SECRET_FILE_PATTERNS.some((re) => re.test(filename));
}

/**
 * Copies non-secret workspace files from `sourceDir` into `destDir`, strictly skipping
 * symlinks, classified secret directories, and classified secret files.
 */
export function stageCleanWorkspace({ sourceDir, destDir }) {
  const srcRoot = path.resolve(sourceDir);
  const dstRoot = path.resolve(destDir);

  if (dstRoot === srcRoot || dstRoot.startsWith(srcRoot + path.sep)) {
    throw new Error('Destination staging directory MUST be outside the source repository.');
  }

  fs.mkdirSync(dstRoot, { recursive: true });

  const stats = {
    copied: 0,
    excluded_secrets: [],
    excluded_dirs: [],
    skipped_symlinks: [],
  };

  function walk(curSrc, curDst, relPrefix) {
    for (const entry of fs.readdirSync(curSrc, { withFileTypes: true })) {
      const srcPath = path.join(curSrc, entry.name);
      const dstPath = path.join(curDst, entry.name);
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;

      // Never follow or copy symlinks (blocks symlink escapes to host secrets)
      if (entry.isSymbolicLink()) {
        stats.skipped_symlinks.push(rel);
        continue;
      }

      if (entry.isDirectory()) {
        if (EXCLUDED_DIR_NAMES.has(entry.name.toLowerCase())) {
          stats.excluded_dirs.push(rel);
          continue;
        }
        fs.mkdirSync(dstPath, { recursive: true });
        walk(srcPath, dstPath, rel);
      } else if (entry.isFile()) {
        if (isExcludedSecretFile(entry.name)) {
          stats.excluded_secrets.push(rel);
          continue;
        }
        fs.copyFileSync(srcPath, dstPath);
        stats.copied++;
      }
    }
  }

  walk(srcRoot, dstRoot, '');
  return stats;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMainModule) {
  const sIdx = process.argv.indexOf('--source');
  const dIdx = process.argv.indexOf('--dest');
  if (sIdx < 0 || dIdx < 0 || !process.argv[sIdx + 1] || !process.argv[dIdx + 1]) {
    console.log('Usage: node configs/sandbox/stage-clean-workspace.mjs --source <repo-dir> --dest <clean-staging-dir>');
    process.exit(0);
  }
  const result = stageCleanWorkspace({
    sourceDir: process.argv[sIdx + 1],
    destDir: process.argv[dIdx + 1],
  });
  console.log(JSON.stringify(result, null, 2));
}
