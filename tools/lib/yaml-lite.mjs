/**
 * Minimal zero-dependency YAML parser for AI-Standards frontmatter,
 * profiles, project manifests, and standard-id-registry.yaml.
 *
 * Supports:
 * - Comments (# ...) and blank lines
 * - Scalar key: value pairs (strings, quoted strings, booleans, numbers)
 * - Inline arrays: [] or [a, b, c]
 * - Block arrays of scalars:
 *     key:
 *       - item1
 *       - item2
 * - Block arrays of flat objects:
 *     items:
 *       - id: STD-SE-001
 *         title: Example
 * - Nested maps (arbitrary indentation depth using spaces)
 */

function stripInlineComment(raw) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(raw[i - 1]))) {
      return raw.slice(0, i).trimEnd();
    }
  }
  return raw.trimEnd();
}

function parseScalar(val) {
  const trimmed = val.trim();
  if (trimmed === '[]') return [];
  if (trimmed === '{}') return {};
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null' || trimmed === '~') return null;
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((part) => parseScalar(part));
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  return trimmed;
}

function tokenizeLines(text) {
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
  const tokens = [];
  for (let i = 0; i < lines.length; i++) {
    const cleaned = stripInlineComment(lines[i]);
    if (!cleaned.trim()) continue;
    const match = cleaned.match(/^(\s*)(.*)$/);
    const indent = match[1].length;
    if (match[1].includes('\t')) {
      throw new Error(`YAML indentation error on line ${i + 1}: tabs are not allowed.`);
    }
    tokens.push({ line: i + 1, indent, text: match[2] });
  }
  return tokens;
}

function parseBlock(tokens, index, minIndent) {
  if (index >= tokens.length) return [null, index];
  const first = tokens[index];
  if (first.text.startsWith('- ') || first.text === '-') {
    return parseSequence(tokens, index, first.indent);
  }
  return parseMapping(tokens, index, minIndent);
}

function parseSequence(tokens, startIndex, seqIndent) {
  const arr = [];
  let i = startIndex;

  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok.indent < seqIndent) break;
    if (tok.indent > seqIndent) {
      throw new Error(`Unexpected indentation in YAML sequence on line ${tok.line}.`);
    }
    if (!tok.text.startsWith('- ') && tok.text !== '-') break;

    const rest = tok.text === '-' ? '' : tok.text.slice(2).trim();
    i++;

    if (!rest) {
      const [nested, nextIdx] = parseBlock(tokens, i, seqIndent + 1);
      arr.push(nested);
      i = nextIdx;
      continue;
    }

    const kvMatch = rest.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
    if (kvMatch) {
      const obj = {};
      const key = kvMatch[1];
      const valRaw = (kvMatch[2] ?? '').trim();
      if (valRaw) {
        obj[key] = parseScalar(valRaw);
      } else if (i < tokens.length && tokens[i].indent > seqIndent) {
        const [nestedVal, nextIdx] = parseBlock(tokens, i, tokens[i].indent);
        obj[key] = nestedVal;
        i = nextIdx;
      } else {
        obj[key] = null;
      }

      if (i < tokens.length && tokens[i].indent > seqIndent) {
        const [extraMap, nextIdx] = parseMapping(tokens, i, tokens[i].indent);
        Object.assign(obj, extraMap);
        i = nextIdx;
      }
      arr.push(obj);
    } else {
      arr.push(parseScalar(rest));
    }
  }

  return [arr, i];
}

function parseMapping(tokens, startIndex, mapIndent) {
  const obj = {};
  let i = startIndex;

  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok.indent < mapIndent) break;
    if (tok.indent > mapIndent) {
      throw new Error(`Unexpected indentation in YAML mapping on line ${tok.line}: "${tok.text}"`);
    }
    if (tok.text.startsWith('- ')) break;

    const kvMatch = tok.text.match(/^([A-Za-z0-9_.-]+):(?:\s*(.*))?$/);
    if (!kvMatch) {
      throw new Error(`Invalid YAML mapping entry on line ${tok.line}: "${tok.text}"`);
    }

    const key = kvMatch[1];
    const valRaw = (kvMatch[2] ?? '').trim();
    i++;

    if (valRaw !== '') {
      obj[key] = parseScalar(valRaw);
    } else if (i < tokens.length && tokens[i].indent > mapIndent) {
      const [nested, nextIdx] = parseBlock(tokens, i, tokens[i].indent);
      obj[key] = nested;
      i = nextIdx;
    } else {
      obj[key] = null;
    }
  }

  return [obj, i];
}

export function parseYaml(text) {
  const tokens = tokenizeLines(text);
  if (tokens.length === 0) return {};
  const [result] = parseBlock(tokens, 0, tokens[0].indent);
  return result;
}

export function extractFrontmatter(markdownText) {
  const normalized = markdownText.replace(/^\uFEFF/, '');
  const match = normalized.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return null;
  return {
    data: parseYaml(match[1]),
    body: normalized.slice(match[0].length),
  };
}
