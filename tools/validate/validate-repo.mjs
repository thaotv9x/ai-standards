#!/usr/bin/env node
/**
 * AI-Standards Automated Repository Validator
 *
 * Validates:
 * 1. JSON Schemas (Draft 2020-12) & executable configs (JSON / XML syntax).
 * 2. Every Core & Stack Standard document frontmatter against schemas/standard.schema.json.
 * 3. Every AI Skill frontmatter against schemas/skill.schema.json + referenced Standard IDs.
 * 4. Every Canonical AI Agent frontmatter against schemas/agent.schema.json + permission/read-only boundaries + referenced Standard/Skill IDs.
 * 5. Every SDLC Workflow frontmatter against schemas/workflow.schema.json + referenced Agent/Standard/Skill IDs + max_repair_attempts <= 2.
 * 6. MCP & Model capability policies + evaluation benchmark JSON files.
 * 7. Bidirectional parity with governance/standard-id-registry.yaml (standards, agents, skills, workflows, ADRs).
 * 8. Every project profile under profiles/*.yaml against schemas/profile.schema.json + path existence.
 * 9. All relative internal Markdown links across the repository.
 *
 * Zero external dependencies — requires Node.js 18+.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractFrontmatter, parseYaml } from '../lib/yaml-lite.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const errors = [];

function fail(msg) {
  errors.push(msg);
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function walkFiles(dir, predicate) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, predicate));
    } else if (!predicate || predicate(full, entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function validateAgainstSimpleSchema(obj, schema, contextLabel) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    fail(`${contextLabel}: expected YAML object.`);
    return;
  }

  for (const req of schema.required || []) {
    if (!(req in obj) || obj[req] === undefined || obj[req] === null) {
      fail(`${contextLabel}: missing required field "${req}".`);
    }
  }

  const props = schema.properties || {};
  if (schema.additionalProperties === false) {
    for (const key of Object.keys(obj)) {
      if (!(key in props)) {
        fail(`${contextLabel}: unknown property "${key}" (additionalProperties=false).`);
      }
    }
  }

  for (const [key, val] of Object.entries(obj)) {
    const def = props[key];
    if (!def || val === undefined || val === null) continue;

    if ('const' in def && JSON.stringify(val) !== JSON.stringify(def.const)) {
      fail(`${contextLabel}.${key}: expected const ${JSON.stringify(def.const)}, got ${JSON.stringify(val)}.`);
      continue;
    }

    if (def.type === 'string') {
      if (typeof val !== 'string') {
        fail(`${contextLabel}.${key}: expected string, got ${typeof val}.`);
        continue;
      }
      if (def.minLength && val.length < def.minLength) {
        fail(`${contextLabel}.${key}: length ${val.length} < minLength ${def.minLength}.`);
      }
      if (def.maxLength && val.length > def.maxLength) {
        fail(`${contextLabel}.${key}: length ${val.length} > maxLength ${def.maxLength}.`);
      }
      if (def.enum && !def.enum.includes(val)) {
        fail(`${contextLabel}.${key}: value "${val}" not in enum [${def.enum.join(', ')}].`);
      }
      if (def.pattern && !new RegExp(def.pattern).test(val)) {
        fail(`${contextLabel}.${key}: value "${val}" does not match pattern ${def.pattern}.`);
      }
    } else if (def.type === 'boolean') {
      if (typeof val !== 'boolean') {
        fail(`${contextLabel}.${key}: expected boolean, got ${typeof val}.`);
      }
    } else if (def.type === 'integer') {
      if (typeof val !== 'number' || !Number.isInteger(val)) {
        fail(`${contextLabel}.${key}: expected integer, got ${typeof val}.`);
        continue;
      }
      if (def.minimum !== undefined && val < def.minimum) {
        fail(`${contextLabel}.${key}: value ${val} < minimum ${def.minimum}.`);
      }
      if (def.maximum !== undefined && val > def.maximum) {
        fail(`${contextLabel}.${key}: value ${val} > maximum ${def.maximum}.`);
      }
    } else if (def.type === 'array') {
      if (!Array.isArray(val)) {
        fail(`${contextLabel}.${key}: expected array.`);
        continue;
      }
      if (def.minItems && val.length < def.minItems) {
        fail(`${contextLabel}.${key}: requires at least ${def.minItems} item(s).`);
      }
      if (def.maxItems !== undefined && val.length > def.maxItems) {
        fail(`${contextLabel}.${key}: exceeds maxItems ${def.maxItems}.`);
      }
      if (def.uniqueItems && new Set(val.map((x) => JSON.stringify(x))).size !== val.length) {
        fail(`${contextLabel}.${key}: duplicate items found.`);
      }
      if (def.items) {
        val.forEach((item, idx) => {
          if (def.items.type === 'object') {
            validateAgainstSimpleSchema(item, def.items, `${contextLabel}.${key}[${idx}]`);
          } else if (def.items.type === 'string' && typeof item !== 'string') {
            fail(`${contextLabel}.${key}: array item expected string.`);
          } else if (typeof item === 'string') {
            if (def.items.enum && !def.items.enum.includes(item)) {
              fail(`${contextLabel}.${key}: item "${item}" not in enum [${def.items.enum.join(', ')}].`);
            }
            if (def.items.pattern && !new RegExp(def.items.pattern).test(item)) {
              fail(`${contextLabel}.${key}: item "${item}" fails pattern ${def.items.pattern}.`);
            }
          }
        });
      }
    } else if (def.type === 'object') {
      validateAgainstSimpleSchema(val, def, `${contextLabel}.${key}`);
    }
  }
}

// 1. Validate JSON schemas & executable configs
const schemaDir = path.join(REPO_ROOT, 'schemas');
const schemas = {};
for (const file of walkFiles(schemaDir, (_, name) => name.endsWith('.json'))) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (parsed.$schema !== 'https://json-schema.org/draft/2020-12/schema') {
      fail(`${path.basename(file)}: $schema must target JSON Schema Draft 2020-12.`);
    }
    schemas[path.basename(file)] = parsed;
  } catch (err) {
    fail(`Invalid JSON schema ${path.basename(file)}: ${err.message}`);
  }
}

const tsConfigPath = path.join(REPO_ROOT, 'configs', 'angular', 'tsconfig.strict.json');
if (fs.existsSync(tsConfigPath)) {
  try {
    JSON.parse(fs.readFileSync(tsConfigPath, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in configs/angular/tsconfig.strict.json: ${err.message}`);
  }
}

const checkstylePath = path.join(REPO_ROOT, 'configs', 'java', 'checkstyle.xml');
if (fs.existsSync(checkstylePath)) {
  const xml = fs.readFileSync(checkstylePath, 'utf8');
  if (!xml.includes('<module name="Checker">') || !xml.includes('</module>')) {
    fail('configs/java/checkstyle.xml appears malformed.');
  }
}

// 2. Load registry
const registryPath = path.join(REPO_ROOT, 'governance', 'standard-id-registry.yaml');
const registry = parseYaml(fs.readFileSync(registryPath, 'utf8'));

// 3. Validate all Standards (Core + Stacks)
const standardSchema = schemas['standard.schema.json'];
const standardFiles = walkFiles(path.join(REPO_ROOT, 'standards'), (_, name) => /^STD-.*\.md$/.test(name));
const foundStandards = new Map();
const coreIds = new Set();
const stackExtends = new Map();

for (const file of standardFiles) {
  const rel = toPosix(path.relative(REPO_ROOT, file));
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = extractFrontmatter(raw);
  if (!parsed) {
    fail(`${rel}: missing YAML frontmatter.`);
    continue;
  }
  const fm = parsed.data;
  validateAgainstSimpleSchema(fm, standardSchema, rel);

  if (fm.id) {
    if (foundStandards.has(fm.id)) {
      fail(`Duplicate Standard ID "${fm.id}" in ${rel} and ${foundStandards.get(fm.id)}.`);
    }
    foundStandards.set(fm.id, rel);
  }

  if (fm.layer === 'core') {
    coreIds.add(fm.id);
    if (!Array.isArray(fm.stacks) || fm.stacks.length !== 1 || fm.stacks[0] !== 'all') {
      fail(`${rel}: core standard MUST set stacks: [all].`);
    }
    if (Array.isArray(fm.extends) && fm.extends.length > 0) {
      fail(`${rel}: core standard MUST NOT extend other standards (extends must be []).`);
    }
  } else if (fm.layer === 'stack') {
    if (!Array.isArray(fm.extends) || fm.extends.length === 0) {
      fail(`${rel}: stack standard MUST extend at least one Core Standard ID.`);
    } else {
      stackExtends.set(fm.id, { rel, refs: fm.extends, raw });
    }
    if (Array.isArray(fm.stacks) && fm.stacks.includes('all')) {
      fail(`${rel}: stack standard MUST NOT include "all" in stacks.`);
    }
    if (!raw.includes('VERSION-POLICY.md')) {
      fail(`${rel}: stack standard MUST reference VERSION-POLICY.md.`);
    }
  }

  if (!raw.includes('Acceptance Criteria') || !raw.includes('**PASS:**') || !raw.includes('**FAIL:**')) {
    fail(`${rel}: missing objective Acceptance Criteria with **PASS:** and **FAIL:** conditions.`);
  }

  if (fm.status === 'deprecated' && !fm.sunset_date) {
    fail(`${rel}: deprecated standard MUST specify sunset_date.`);
  }

  if (Array.isArray(fm.enforcement_configs)) {
    for (const cfg of fm.enforcement_configs) {
      if (!fs.existsSync(path.join(REPO_ROOT, cfg))) {
        fail(`${rel}: enforcement_config path does not exist: ${cfg}`);
      }
    }
  }
}

for (const [sid, { rel, refs, raw }] of stackExtends.entries()) {
  const refSecIdx = raw.indexOf('## 6. References');
  const refSection = refSecIdx >= 0 ? raw.slice(refSecIdx) : '';
  for (const ref of refs) {
    if (!coreIds.has(ref)) {
      fail(`${rel} (${sid}): extends "${ref}" which is not an existing Core Standard ID.`);
    }
    if (!new RegExp(`\\[${ref}\\]\\([^)]+\\.md\\)`).test(refSection)) {
      fail(`${rel} (${sid}): extended Core Standard "${ref}" MUST be linked via relative Markdown link in Section 6 References.`);
    }
  }
}

// 4. Validate all AI Skills
const skillSchema = schemas['skill.schema.json'];
const skillFiles = walkFiles(path.join(REPO_ROOT, 'ai', 'skills'), (_, name) => /^SKL-.*\.md$/.test(name));
const foundSkills = new Map();

for (const file of skillFiles) {
  const rel = toPosix(path.relative(REPO_ROOT, file));
  const parsed = extractFrontmatter(fs.readFileSync(file, 'utf8'));
  if (!parsed) {
    fail(`${rel}: missing YAML frontmatter.`);
    continue;
  }
  const fm = parsed.data;
  validateAgainstSimpleSchema(fm, skillSchema, rel);

  if (fm.id) {
    if (foundSkills.has(fm.id)) {
      fail(`Duplicate Skill ID "${fm.id}" in ${rel}.`);
    }
    foundSkills.set(fm.id, rel);
  }

  if (fm.layer === 'core') {
    if (!Array.isArray(fm.stacks) || fm.stacks.length !== 1 || fm.stacks[0] !== 'all') {
      fail(`${rel}: core skill MUST set stacks: [all].`);
    }
  } else if (fm.layer === 'stack') {
    if (Array.isArray(fm.stacks) && fm.stacks.includes('all')) {
      fail(`${rel}: stack skill MUST NOT include "all" in stacks.`);
    }
  }

  for (const ref of fm.standards_referenced || []) {
    if (!foundStandards.has(ref)) {
      fail(`${rel}: standards_referenced contains unknown Standard ID "${ref}".`);
    }
  }
}

// 5. Validate all Canonical AI Agents
const agentSchema = schemas['agent.schema.json'];
const agentFiles = walkFiles(path.join(REPO_ROOT, 'ai', 'agents'), (_, name) => /^AGT-.*\.md$/.test(name));
const foundAgents = new Map();

for (const file of agentFiles) {
  const rel = toPosix(path.relative(REPO_ROOT, file));
  const parsed = extractFrontmatter(fs.readFileSync(file, 'utf8'));
  if (!parsed) {
    fail(`${rel}: missing YAML frontmatter.`);
    continue;
  }
  const fm = parsed.data;
  validateAgainstSimpleSchema(fm, agentSchema, rel);

  if (fm.id) {
    if (foundAgents.has(fm.id)) {
      fail(`Duplicate Agent ID "${fm.id}" in ${rel}.`);
    }
    foundAgents.set(fm.id, rel);
  }

  // Enforce strict role & permission separation
  if (fm.role_type === 'reviewer') {
    if (fm.permission_tier !== 'read-only' || fm.enable_write_tools !== false || fm.enable_subagent_tools !== false || (fm.allowed_write_paths || []).length > 0) {
      fail(`${rel}: reviewer agent MUST be strictly read-only with enable_write_tools=false, enable_subagent_tools=false, and allowed_write_paths=[].`);
    }
  }
  if (fm.role_type === 'orchestrator') {
    if (fm.permission_tier !== 'read-only' || fm.enable_write_tools !== false || fm.enable_subagent_tools !== true || (fm.allowed_write_paths || []).length > 0) {
      fail(`${rel}: orchestrator agent MUST have permission_tier=read-only, enable_write_tools=false, enable_subagent_tools=true, and allowed_write_paths=[].`);
    }
  }
  if (fm.permission_tier === 'read-only') {
    if (fm.enable_write_tools !== false || (fm.allowed_write_paths || []).length > 0) {
      fail(`${rel}: read-only agent MUST set enable_write_tools=false and allowed_write_paths=[].`);
    }
  }

  for (const ref of fm.standards_bound || []) {
    if (!foundStandards.has(ref)) {
      fail(`${rel}: standards_bound contains unknown Standard ID "${ref}".`);
    }
  }
  for (const sk of fm.skills_bound || []) {
    if (!foundSkills.has(sk)) {
      fail(`${rel}: skills_bound contains unknown Skill ID "${sk}".`);
    }
  }
}

// 6. Validate all SDLC Workflows
const workflowSchema = schemas['workflow.schema.json'];
const workflowFiles = walkFiles(path.join(REPO_ROOT, 'workflows'), (_, name) => name.endsWith('.md') && name !== 'README.md');
const foundWorkflows = new Map();

for (const file of workflowFiles) {
  const rel = toPosix(path.relative(REPO_ROOT, file));
  const parsed = extractFrontmatter(fs.readFileSync(file, 'utf8'));
  if (!parsed) {
    fail(`${rel}: missing YAML frontmatter.`);
    continue;
  }
  const fm = parsed.data;
  validateAgainstSimpleSchema(fm, workflowSchema, rel);

  if (fm.id) {
    if (foundWorkflows.has(fm.id)) {
      fail(`Duplicate Workflow ID "${fm.id}" in ${rel}.`);
    }
    foundWorkflows.set(fm.id, rel);
  }

  if (fm.orchestrator && !foundAgents.has(fm.orchestrator)) {
    fail(`${rel}: orchestrator "${fm.orchestrator}" is not a registered Agent ID.`);
  }
  for (const agt of fm.agents_involved || []) {
    if (!foundAgents.has(agt)) {
      fail(`${rel}: agents_involved contains unknown Agent ID "${agt}".`);
    }
  }
  for (const std of fm.standards_referenced || []) {
    if (!foundStandards.has(std)) {
      fail(`${rel}: standards_referenced contains unknown Standard ID "${std}".`);
    }
  }
  for (const sk of fm.skills_referenced || []) {
    if (!foundSkills.has(sk)) {
      fail(`${rel}: skills_referenced contains unknown Skill ID "${sk}".`);
    }
  }
}

// 7. Validate MCP Policy, Model Policy, and Evaluation Benchmark Fixtures
const mcpPolicyPath = path.join(REPO_ROOT, 'ai', 'mcp', 'tool-permission-policy.yaml');
if (fs.existsSync(mcpPolicyPath)) {
  const mcpPolicy = parseYaml(fs.readFileSync(mcpPolicyPath, 'utf8'));
  validateAgainstSimpleSchema(mcpPolicy, schemas['mcp-policy.schema.json'], 'ai/mcp/tool-permission-policy.yaml');
  for (const cat of mcpPolicy.categories || []) {
    for (const agt of [...(cat.read_agents || []), ...(cat.write_agents || [])]) {
      if (!foundAgents.has(agt)) {
        fail(`ai/mcp/tool-permission-policy.yaml (${cat.category}): unknown Agent ID "${agt}".`);
      }
    }
  }
}

const modelPolicyPath = path.join(REPO_ROOT, 'ai', 'models', 'model-capability-policy.yaml');
if (fs.existsSync(modelPolicyPath)) {
  try {
    const modelPolicy = parseYaml(fs.readFileSync(modelPolicyPath, 'utf8'));
    const highTier = modelPolicy?.tiers?.['tier-reasoning-high'];
    if (!highTier || highTier.allow_downgrade_on_quota_exhaustion !== false) {
      fail('ai/models/model-capability-policy.yaml: tier-reasoning-high MUST set allow_downgrade_on_quota_exhaustion=false.');
    }
    for (const [tierName, tierCfg] of Object.entries(modelPolicy?.tiers || {})) {
      for (const agt of tierCfg.assigned_agents || []) {
        if (!foundAgents.has(agt)) {
          fail(`ai/models/model-capability-policy.yaml (${tierName}): unknown Agent ID "${agt}".`);
        }
      }
    }
  } catch (err) {
    fail(`Invalid YAML in ai/models/model-capability-policy.yaml: ${err.message}`);
  }
}

const benchmarkDir = path.join(REPO_ROOT, 'ai', 'evaluation', 'benchmarks');
const benchmarkFiles = walkFiles(benchmarkDir, (_, name) => name.endsWith('.json'));
for (const file of benchmarkFiles) {
  try {
    JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${toPosix(path.relative(REPO_ROOT, file))}: ${err.message}`);
  }
}

// Validate local MCP template (disabled by default, zero auto-install, zero prod DB credentials)
const mcpTemplatePath = path.join(REPO_ROOT, 'ai', 'mcp', 'local-mcp-template.json');
if (fs.existsSync(mcpTemplatePath)) {
  try {
    const rawMcp = fs.readFileSync(mcpTemplatePath, 'utf8');
    const tpl = JSON.parse(rawMcp);
    if (tpl.enabled !== false) fail('ai/mcp/local-mcp-template.json: enabled MUST be false.');
    if (tpl.auto_install !== false) fail('ai/mcp/local-mcp-template.json: auto_install MUST be false.');
    if (tpl.allow_production_db_credentials !== false) {
      fail('ai/mcp/local-mcp-template.json: allow_production_db_credentials MUST be false.');
    }
    if (tpl.default_mode !== 'read-only') fail('ai/mcp/local-mcp-template.json: default_mode MUST be "read-only".');
    if (/(?:postgres|mysql|mssql|oracle):\/\/[^\s<]/i.test(rawMcp) || /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/.test(rawMcp)) {
      fail('ai/mcp/local-mcp-template.json: MUST NOT contain real database URIs or secrets.');
    }
    for (const [srvName, srv] of Object.entries(tpl.mcpServers || {})) {
      if (srv.enabled !== false) fail(`ai/mcp/local-mcp-template.json (${srvName}): server enabled MUST be false.`);
      if (srv.access_mode !== 'read-only') fail(`ai/mcp/local-mcp-template.json (${srvName}): access_mode MUST be "read-only".`);
      for (const agt of srv.allowed_agents || []) {
        if (!foundAgents.has(agt)) fail(`ai/mcp/local-mcp-template.json (${srvName}): unknown Agent ID "${agt}".`);
      }
    }
  } catch (err) {
    fail(`Invalid JSON in ai/mcp/local-mcp-template.json: ${err.message}`);
  }
}

// Validate sandbox Devcontainer reference configuration
const sandboxCfgPath = path.join(REPO_ROOT, 'configs', 'sandbox', 'devcontainer.sandbox.json');
if (fs.existsSync(sandboxCfgPath)) {
  try {
    const sb = JSON.parse(fs.readFileSync(sandboxCfgPath, 'utf8'));
    if (!sb.remoteUser || sb.remoteUser === 'root') {
      fail('configs/sandbox/devcontainer.sandbox.json: remoteUser MUST be a non-root user.');
    }
    if ('excludedHostPathsPolicy' in sb) {
      fail('configs/sandbox/devcontainer.sandbox.json: MUST NOT include un-enforced custom excludedHostPathsPolicy key.');
    }
    if (typeof sb.workspaceMount !== 'string' || sb.workspaceMount.includes('${localWorkspaceFolder}')) {
      fail('configs/sandbox/devcontainer.sandbox.json: workspaceMount MUST mount staged clean workspace (${localEnv:AI_STANDARDS_STAGED_WORKSPACE}), not raw ${localWorkspaceFolder}.');
    }
    const runArgs = Array.isArray(sb.runArgs) ? sb.runArgs : [];
    for (const reqArg of ['--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges:true', '--network=none']) {
      if (!runArgs.includes(reqArg)) {
        fail(`configs/sandbox/devcontainer.sandbox.json: runArgs missing required hardening flag "${reqArg}".`);
      }
    }
  } catch (err) {
    fail(`Invalid JSON in configs/sandbox/devcontainer.sandbox.json: ${err.message}`);
  }
}

// 8. Verify bidirectional registry parity
function checkRegistryGroup(regEntries, diskMap, label) {
  const regMap = new Map();
  for (const item of regEntries || []) {
    if (regMap.has(item.id)) fail(`Registry duplicate ${label} ID: ${item.id}`);
    regMap.set(item.id, item.path);
    if (!fs.existsSync(path.join(REPO_ROOT, item.path))) {
      fail(`Registry ${label} ${item.id} points to missing path: ${item.path}`);
    }
  }
  for (const [id, rel] of diskMap.entries()) {
    if (!regMap.has(id)) fail(`Unregistered ${label} on disk: ${id} (${rel})`);
    else if (regMap.get(id) !== rel) {
      fail(`Registry path mismatch for ${label} ${id}: registry="${regMap.get(id)}" vs disk="${rel}"`);
    }
  }
  for (const [id] of regMap.entries()) {
    if (!diskMap.has(id)) fail(`Registered ${label} missing on disk: ${id}`);
  }
}

checkRegistryGroup(registry.allocated?.standards, foundStandards, 'standard');
checkRegistryGroup(registry.allocated?.agents, foundAgents, 'agent');
checkRegistryGroup(registry.allocated?.skills, foundSkills, 'skill');
checkRegistryGroup(registry.allocated?.workflows, foundWorkflows, 'workflow');

for (const adr of registry.allocated?.adrs || []) {
  if (!fs.existsSync(path.join(REPO_ROOT, adr.path))) {
    fail(`Registry ADR ${adr.id} missing on disk: ${adr.path}`);
  }
}

// 9. Validate all Profiles
const profileSchema = schemas['profile.schema.json'];
const profileFiles = walkFiles(path.join(REPO_ROOT, 'profiles'), (_, name) => name.endsWith('.yaml'));
for (const file of profileFiles) {
  const rel = toPosix(path.relative(REPO_ROOT, file));
  const profile = parseYaml(fs.readFileSync(file, 'utf8'));
  validateAgainstSimpleSchema(profile, profileSchema, rel);

  const inc = profile.include || {};
  for (const domain of inc.core_domains || []) {
    const domainDir = path.join(REPO_ROOT, 'standards', 'core', domain);
    if (!fs.existsSync(domainDir)) fail(`${rel}: missing core_domain directory ${domain}`);
  }
  for (const listKey of ['stacks', 'agents', 'skills', 'workflows', 'templates', 'configs']) {
    for (const p of inc[listKey] || []) {
      if (!fs.existsSync(path.join(REPO_ROOT, p))) {
        fail(`${rel}: include.${listKey} references missing path "${p}"`);
      }
    }
  }
}

// 10. Validate internal relative Markdown links
const mdFiles = walkFiles(REPO_ROOT, (_, name) => name.endsWith('.md'));
const linkRegex = /\[[^\]]+\]\(([^)#\s]+)(?:#[^)\s]+)?\)/g;
for (const file of mdFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(file);
  let m;
  while ((m = linkRegex.exec(content)) !== null) {
    const target = m[1];
    if (/^(https?:\/\/|mailto:|#)/i.test(target)) continue;
    const resolved = path.resolve(dir, target);
    if (!fs.existsSync(resolved)) {
      fail(`Broken Markdown link in ${toPosix(path.relative(REPO_ROOT, file))}: "${target}"`);
    }
  }
}

// Summary output
console.log('AI-Standards Validation Summary');
console.log(`- JSON Schemas: ${Object.keys(schemas).length}`);
console.log(`- Standards:    ${foundStandards.size} (${coreIds.size} core, ${stackExtends.size} stack)`);
console.log(`- AI Agents:    ${foundAgents.size}`);
console.log(`- AI Skills:    ${foundSkills.size}`);
console.log(`- Workflows:    ${foundWorkflows.size}`);
console.log(`- Benchmarks:   ${benchmarkFiles.length}`);
console.log(`- Profiles:     ${profileFiles.length}`);
console.log(`- Markdown:     ${mdFiles.length} files link-checked`);

if (errors.length > 0) {
  console.error(`\nFAILED with ${errors.length} error(s):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log('\nPASSED: 0 errors.');
