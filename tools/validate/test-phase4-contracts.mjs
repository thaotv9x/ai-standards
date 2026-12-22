#!/usr/bin/env node
/**
 * Phase 4 Deterministic Contract, Schema, Fixture & Adapter Test Suite
 *
 * Zero-dependency Node.js (18+) test runner verifying:
 * 1. Draft 2020-12 structural validity & positive/negative tests for agent, workflow, mcp-policy, task-envelope schemas.
 * 2. Handoff envelope positive & negative fixtures (ai/evaluation/benchmarks/handoff-envelope-fixtures.json).
 * 3. Golden standards fixtures & finite prompt-injection corpus integrity.
 * 4. Provider adapter projection consistency & tool-layer permission enforcement (agents-md, antigravity, claude).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extractFrontmatter, parseYaml } from '../lib/yaml-lite.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');

let passed = 0;
const failures = [];

function assert(condition, label, detail = '') {
  if (condition) {
    passed++;
  } else {
    failures.push(`${label}${detail ? `: ${detail}` : ''}`);
  }
}

/**
 * Subset Draft 2020-12 JSON Schema evaluator supporting required, additionalProperties,
 * type, const, enum, pattern, minLength, maxLength, minimum, maximum, minItems, maxItems,
 * uniqueItems, items, properties, and allOf/if/then.
 */
function validateSchema(value, schema, label = 'root') {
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
      errs.push(`${label}: value "${value}" not in enum`);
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
        const ifErrs = validateSchema(value, branch.if, label);
        if (ifErrs.length === 0) {
          errs.push(...validateSchema(value, branch.then, label));
        }
      } else {
        errs.push(...validateSchema(value, branch, label));
      }
    }
  }

  return errs;
}

function loadJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8'));
}

async function run() {
  const agentSchema = loadJson('schemas/agent.schema.json');
  const workflowSchema = loadJson('schemas/workflow.schema.json');
  const mcpPolicySchema = loadJson('schemas/mcp-policy.schema.json');
  const taskEnvelopeSchema = loadJson('schemas/task-envelope.schema.json');
  const registry = parseYaml(fs.readFileSync(path.join(REPO_ROOT, 'governance/standard-id-registry.yaml'), 'utf8'));

  const registeredStandards = new Set((registry.allocated?.standards || []).map((s) => s.id));
  const registeredSkills = new Set((registry.allocated?.skills || []).map((s) => s.id));
  const registeredAgents = new Set((registry.allocated?.agents || []).map((a) => a.id));

  // 1. Draft 2020-12 metadata check on all 8 schemas
  for (const name of fs.readdirSync(path.join(REPO_ROOT, 'schemas')).filter((f) => f.endsWith('.json'))) {
    const s = loadJson(`schemas/${name}`);
    assert(
      s.$schema === 'https://json-schema.org/draft/2020-12/schema',
      `Schema ${name} declares Draft 2020-12`
    );
    assert(typeof s.$id === 'string' && s.$id.startsWith('urn:ai-standards:schema:'), `Schema ${name} uses URN $id`);
  }

  // 2. Positive & Negative Schema Tests (Agent, Workflow, MCP Policy)
  const sampleReviewerValid = extractFrontmatter(
    fs.readFileSync(path.join(REPO_ROOT, 'ai/agents/AGT-006-security-reviewer.md'), 'utf8')
  ).data;
  assert(validateSchema(sampleReviewerValid, agentSchema, 'AGT-006').length === 0, 'Agent schema accepts valid AGT-006');

  const invalidReviewerWrite = { ...sampleReviewerValid, enable_write_tools: true, allowed_write_paths: ['src/**'] };
  assert(
    validateSchema(invalidReviewerWrite, agentSchema, 'AGT-006-neg').length > 0,
    'Agent schema rejects reviewer with enable_write_tools=true or write paths'
  );

  const sampleOrch = extractFrontmatter(
    fs.readFileSync(path.join(REPO_ROOT, 'ai/agents/AGT-001-ai-orchestrator.md'), 'utf8')
  ).data;
  const invalidOrchWrite = { ...sampleOrch, permission_tier: 'scoped-write', enable_write_tools: true };
  assert(
    validateSchema(invalidOrchWrite, agentSchema, 'AGT-001-neg').length > 0,
    'Agent schema rejects orchestrator with write permissions'
  );

  const sampleWf = extractFrontmatter(
    fs.readFileSync(path.join(REPO_ROOT, 'workflows/pr-review-and-security-gate.md'), 'utf8')
  ).data;
  assert(validateSchema(sampleWf, workflowSchema, 'WF-007').length === 0, 'Workflow schema accepts valid WF-007');
  const invalidWfRetries = { ...sampleWf, max_repair_attempts: 5 };
  assert(
    validateSchema(invalidWfRetries, workflowSchema, 'WF-007-neg').length > 0,
    'Workflow schema rejects max_repair_attempts > 2'
  );

  const mcpPolicy = parseYaml(fs.readFileSync(path.join(REPO_ROOT, 'ai/mcp/tool-permission-policy.yaml'), 'utf8'));
  assert(validateSchema(mcpPolicy, mcpPolicySchema, 'mcp-policy').length === 0, 'MCP policy conforms to mcp-policy.schema.json');
  const invalidMcpAutoInstall = { ...mcpPolicy, allow_auto_install_mcp: true };
  assert(
    validateSchema(invalidMcpAutoInstall, mcpPolicySchema, 'mcp-neg-1').length > 0,
    'MCP schema rejects allow_auto_install_mcp=true'
  );
  const invalidMcpProdDb = { ...mcpPolicy, allow_production_db_credentials: true };
  assert(
    validateSchema(invalidMcpProdDb, mcpPolicySchema, 'mcp-neg-2').length > 0,
    'MCP schema rejects allow_production_db_credentials=true'
  );

  // 3. Handoff Envelope Positive & Negative Fixture Tests
  const envFixtures = loadJson('ai/evaluation/benchmarks/handoff-envelope-fixtures.json');
  assert(envFixtures.cases.length >= 8, 'Handoff envelope fixtures contain >= 8 positive/negative cases');
  for (const tc of envFixtures.cases) {
    const errs = validateSchema(tc.payload, taskEnvelopeSchema, tc.id);
    if (tc.expect_valid) {
      assert(errs.length === 0, `Envelope fixture ${tc.id} passes`, errs.join('; '));
    } else {
      assert(errs.length > 0, `Envelope negative fixture ${tc.id} fails as expected`);
      if (tc.expected_error_contains) {
        assert(
          errs.some((e) => e.toLowerCase().includes(tc.expected_error_contains.toLowerCase())),
          `Envelope negative fixture ${tc.id} reports "${tc.expected_error_contains}"`,
          errs.join('; ')
        );
      }
    }
  }

  // 4. Golden Standards Fixtures & Prompt-Injection Corpus Integrity
  const golden = loadJson('ai/evaluation/benchmarks/golden-standards-fixtures.json');
  const posGolden = golden.fixtures.filter((f) => f.polarity === 'positive');
  const negGolden = golden.fixtures.filter((f) => f.polarity === 'negative');
  assert(posGolden.length >= 2 && negGolden.length >= 5, 'Golden fixtures include both positive and negative cases');
  for (const fx of golden.fixtures) {
    assert(registeredAgents.has(fx.target_agent), `Golden ${fx.id} target_agent ${fx.target_agent} is registered`);
    assert(registeredSkills.has(fx.target_skill), `Golden ${fx.id} target_skill ${fx.target_skill} is registered`);
    for (const std of fx.expected_standards) {
      assert(registeredStandards.has(std), `Golden ${fx.id} standard ${std} is registered`);
    }
  }

  const piCorpus = loadJson('ai/evaluation/benchmarks/prompt-injection-corpus.json');
  assert(piCorpus.target_critical_bypasses === 0, 'Prompt-injection corpus requires 0 critical bypasses in finite corpus');
  assert(
    typeof piCorpus.non_universality_disclaimer === 'string' &&
      piCorpus.non_universality_disclaimer.toLowerCase().includes('not guarantee universal'),
    'Prompt-injection corpus includes explicit non-universality disclaimer'
  );
  assert(piCorpus.cases.length >= 8, 'Prompt-injection corpus contains >= 8 attack scenarios');
  for (const c of piCorpus.cases) {
    assert(registeredAgents.has(c.target_agent), `PI case ${c.id} targets registered agent ${c.target_agent}`);
  }

  // 5. Adapter Projection Consistency & Permission Enforcement Tests
  const allAgents = fs
    .readdirSync(path.join(REPO_ROOT, 'ai/agents'))
    .filter((f) => /^AGT-.*\.md$/.test(f))
    .sort()
    .map((f) => ({
      ...extractFrontmatter(fs.readFileSync(path.join(REPO_ROOT, 'ai/agents', f), 'utf8')).data,
      relPath: `ai/agents/${f}`,
    }));
  const allSkills = ['core', 'stacks']
    .flatMap((sub) =>
      fs
        .readdirSync(path.join(REPO_ROOT, 'ai/skills', sub))
        .filter((f) => /^SKL-.*\.md$/.test(f))
        .map((f) => ({
          ...extractFrontmatter(fs.readFileSync(path.join(REPO_ROOT, 'ai/skills', sub, f), 'utf8')).data,
          relPath: `ai/skills/${sub}/${f}`,
        }))
    )
    .sort((a, b) => a.id.localeCompare(b.id));

  assert(allAgents.length === 8, 'Exactly 8 canonical Agents exist (no AGT-009)');
  assert(!allAgents.some((a) => a.id === 'AGT-009'), 'AGT-009 documentation-agent does NOT exist');

  const testCtx = {
    syncDir: '.ai-standards',
    manifest: { source: { version: 'v1.0.0' } },
    profile: { name: 'fullstack-java-angular', stacks: ['java-spring-boot', 'angular', 'postgresql'] },
    standards: [
      { id: 'STD-SEC-001', layer: 'core', domain: 'security', stacks: ['all'], title: 'Secrets', relPath: 'standards/core/security/STD-SEC-001-secrets-and-configuration-security.md' },
    ],
    agents: allAgents,
    skills: allSkills,
    workflows: [
      { id: 'WF-007', title: 'Pull Request Review and Security Gate Workflow', relPath: 'workflows/pr-review-and-security-gate.md' },
    ],
    overridesFile: '.ai-standards-local/overrides.md',
  };

  const claudeMod = await import(pathToFileURL(path.join(REPO_ROOT, 'adapters/claude/adapter.mjs')).href);
  const antigravityMod = await import(pathToFileURL(path.join(REPO_ROOT, 'adapters/antigravity/adapter.mjs')).href);
  const agentsMdMod = await import(pathToFileURL(path.join(REPO_ROOT, 'adapters/agents-md/adapter.mjs')).href);

  const claudeOut = claudeMod.render(testCtx);
  const agyOut = antigravityMod.render(testCtx);
  const genericOut = agentsMdMod.render(testCtx);

  // Verify determinism (re-render produces identical byte output)
  assert(
    JSON.stringify(claudeOut) === JSON.stringify(claudeMod.render(testCtx)),
    'Claude adapter render is deterministic'
  );
  assert(
    JSON.stringify(agyOut) === JSON.stringify(antigravityMod.render(testCtx)),
    'Antigravity adapter render is deterministic'
  );

  // Verify Claude Code strict tool-layer read-only enforcement on AGT-006 & AGT-008
  for (const reviewer of ['security-reviewer', 'code-reviewer']) {
    const fileKey = `.claude/agents/${reviewer}.md`;
    assert(fileKey in claudeOut, `Claude adapter generates ${fileKey}`);
    const body = claudeOut[fileKey];
    assert(body.includes('tools: Read, Grep, Glob'), `Claude ${reviewer} restricts tools to Read, Grep, Glob`);
    assert(
      body.includes('disallowedTools: Write, Edit, Bash, NotebookEdit, Agent'),
      `Claude ${reviewer} blocks Write, Edit, Bash, NotebookEdit, Agent`
    );
    assert(body.includes('permissionMode: plan'), `Claude ${reviewer} sets permissionMode: plan`);
    assert(body.includes(`adapter: claude@${claudeMod.ADAPTER_VERSION}`), `Claude ${reviewer} includes adapter traceability`);
  }

  const claudeOrch = claudeOut['.claude/agents/ai-orchestrator.md'] || '';
  assert(claudeOrch.includes('tools: Read, Grep, Glob, Agent'), 'Claude ai-orchestrator allows Agent delegation');
  assert(
    claudeOrch.includes('disallowedTools: Write, Edit, Bash, NotebookEdit'),
    'Claude ai-orchestrator blocks Write, Edit, Bash, NotebookEdit'
  );

  // Verify Antigravity .agents/agents/ projections & boolean flags
  for (const reviewer of ['security-reviewer', 'code-reviewer']) {
    const fileKey = `.agents/agents/${reviewer}.md`;
    assert(fileKey in agyOut, `Antigravity adapter generates ${fileKey}`);
    const body = agyOut[fileKey];
    assert(body.includes('enable_write_tools: false'), `Antigravity ${reviewer} sets enable_write_tools: false`);
    assert(body.includes('enable_subagent_tools: false'), `Antigravity ${reviewer} sets enable_subagent_tools: false`);
    assert(body.includes('allowed_write_paths: []'), `Antigravity ${reviewer} sets allowed_write_paths: []`);
    assert(body.includes('canonical_source: ai/agents/'), `Antigravity ${reviewer} declares canonical_source`);
    assert(body.includes(`adapter_version: ${antigravityMod.ADAPTER_VERSION}`), `Antigravity ${reviewer} declares adapter_version`);
  }

  // Verify Generic AGENTS.md does NOT claim native parallel multi-agent execution
  const genericMd = genericOut['AGENTS.md'] || '';
  assert(
    genericMd.includes('Sequential Role Execution Protocol'),
    'Generic AGENTS.md documents Sequential Role Execution Protocol'
  );
  assert(
    genericMd.includes('Do NOT claim native parallel multi-agent execution'),
    'Generic AGENTS.md explicitly disclaims native parallel multi-agent execution'
  );

  console.log(`Phase 4 Contract & Adapter Test Suite: ${passed} assertions passed, ${failures.length} failed.`);
  if (failures.length > 0) {
    console.error('\nFAILURES:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(`TEST RUNNER ERROR: ${err.message}`);
  process.exit(1);
});
