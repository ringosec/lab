// Daily registry-wide MCP history. Spec: .sdlc/intents/registry-history/spec.md
// Untrusted input: tarballs are gunzipped and read IN MEMORY, parsed with espree, never written,
// installed, required or run.
// Usage: node history.mjs [--date YYYY-MM-DD] [--limit N] [--dir data/history]
//        node history.mjs --parse <file.tgz>      (print the tools found in one tarball)
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { gzipSync as gz } from 'node:zlib';
import { DAY, load as loadDay } from './drift.mjs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import * as espree from 'espree';

const MAX_TGZ = 20 * 2 ** 20, MAX_FILE = 5 * 2 ** 20, MAX_SRC = 10_000, PAR = 8;
const NPM_SEARCH_CAP = 5000; // measured 2026-12-13: npm search wraps to page 1 past from=5000
const REG = 'https://registry.modelcontextprotocol.io/v0/servers';

// ---------- tar (ustar + pax path) in memory ----------
export function readTar(gz) {
  const buf = gunzipSync(gz, { maxOutputLength: 200 * 2 ** 20 });
  const files = [];
  let paxPath = null;
  for (let off = 0; off + 512 <= buf.length;) {
    const h = buf.subarray(off, off + 512);
    if (h.every((b) => b === 0)) break;
    const str = (a, b) => h.subarray(a, b).toString('utf8').replace(/\0.*$/s, '');
    const size = parseInt(str(124, 136).trim() || '0', 8);
    const type = String.fromCharCode(h[156] || 48);
    const prefix = str(345, 500);
    const body = buf.subarray(off + 512, off + 512 + size);
    if (type === 'x') {
      const m = body.toString('utf8').match(/\d+ path=([^\n]*)\n/);
      paxPath = m ? m[1] : null;
    } else if (type === '0' || type === '7') {
      const name = paxPath ?? (prefix ? `${prefix}/${str(0, 100)}` : str(0, 100));
      files.push({ name: name.replace(/^package\//, ''), data: body });
      paxPath = null;
    } else paxPath = null; // dirs, links, GNU extensions: ignored (ponytail: GNU 'L' long names skipped, npm writes pax)
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}

// ---------- static tool extraction ----------
const str = (n) => {
  if (!n) return null;
  if (n.type === 'Literal' && typeof n.value === 'string') return n.value;
  if (n.type === 'TemplateLiteral' && n.expressions.length === 0) return n.quasis[0].value.cooked;
  if (n.type === 'BinaryExpression' && n.operator === '+') {
    const a = str(n.left), b = str(n.right);
    return a !== null && b !== null ? a + b : null;
  }
  return null;
};
const NOJSON = Symbol('nojson');
const json = (n) => {
  switch (n?.type) {
    case 'Literal': return n.regex ? NOJSON : n.value;
    case 'TemplateLiteral': return str(n) ?? NOJSON;
    case 'UnaryExpression': return n.operator === '-' && typeof n.argument.value === 'number' ? -n.argument.value : NOJSON;
    case 'ArrayExpression': { const a = n.elements.map(json); return a.includes(NOJSON) ? NOJSON : a; }
    case 'ObjectExpression': {
      const o = {};
      for (const p of n.properties) {
        if (p.type !== 'Property' || p.computed || p.kind !== 'init') return NOJSON;
        const k = p.key.type === 'Identifier' ? p.key.name : p.key.value;
        const v = json(p.value);
        if (v === NOJSON) return NOJSON;
        o[k] = v;
      }
      return o;
    }
    default: return NOJSON;
  }
};
const isFn = (n) => /Function/.test(n?.type ?? '');
const prop = (obj, ...names) => obj.properties.find((p) => p.type === 'Property' && !p.computed &&
  names.includes(p.key.name ?? p.key.value))?.value;

function toolsIn(code, file) {
  let ast;
  for (const sourceType of ['module', 'script', 'commonjs']) {
    try { ast = espree.parse(code, { ecmaVersion: 'latest', sourceType, range: true }); break; } catch {}
  }
  if (!ast) return null;
  const out = [];
  const schema = (n) => {
    if (!n) return { inputSchema: null, schemaForm: 'none' };
    const j = json(n);
    return j !== NOJSON ? { inputSchema: j, schemaForm: 'json' }
      : { inputSchema: code.slice(...n.range).slice(0, MAX_SRC), schemaForm: 'source' };
  };
  const add = (name, description, sNode) => out.push({ name, description, ...schema(sNode), file });
  const walk = (n) => {
    if (!n || typeof n.type !== 'string') return;
    const c = n.type === 'CallExpression' ? n.callee : null;
    const m = c?.type === 'Identifier' ? c.name : c?.type === 'MemberExpression' && !c.computed ? c.property.name : null;
    if (m) {
      const a = n.arguments, name = str(a[0]);
      if (/^(tool|registerTool|defineTool|createTool)$/.test(m) && name !== null && a[1]?.type === 'ObjectExpression') {
        // registerTool(name, {description, inputSchema}) and framework tool(name, {description, input})
        add(name, str(prop(a[1], 'description')), prop(a[1], 'inputSchema', 'input', 'parameters', 'schema'));
      } else if (m === 'addTool' && a[0]?.type === 'ObjectExpression' && str(prop(a[0], 'name')) !== null) {
        // FastMCP addTool({name, description, parameters})
        add(str(prop(a[0], 'name')), str(prop(a[0], 'description')), prop(a[0], 'parameters', 'inputSchema'));
      } else if (m === 'tool' && c.type === 'MemberExpression' && name !== null && a.length >= 2) {
        // McpServer.tool(name, [description], [paramsSchema], [annotations], cb)
        const rest = a.slice(1).filter((x) => !isFn(x));
        const desc = str(rest[0]);
        add(name, desc, rest[desc !== null ? 1 : 0]);
      }
    } else if (n.type === 'ObjectExpression') {
      const name = str(prop(n, 'name')), s = prop(n, 'inputSchema', 'input_schema');
      if (name !== null && s) add(name, str(prop(n, 'description')), s);
    }
    for (const k in n) {
      if (k === 'parent' || k === 'range') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') walk(v);
    }
  };
  walk(ast);
  return out;
}

export function extract(files) {
  const js = files.filter((f) => /\.(m|c)?js$/.test(f.name) && f.data.length <= MAX_FILE)
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!js.length) return { extract: 'no-js', tools: [] };
  const byName = new Map();
  let parsed = 0;
  for (const f of js) {
    const t = toolsIn(f.data.toString('utf8'), f.name);
    if (!t) continue;
    parsed++;
    for (const x of t) if (!byName.has(x.name)) byName.set(x.name, x); // ponytail: first file wins (cjs/esm dupes)
  }
  if (!parsed) return { extract: 'parse-error', tools: [] };
  const tools = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { extract: tools.length ? 'ok' : 'no-tools', tools };
}

// ---------- listing ----------
const getJson = async (url, tries = 4) => {
  for (let i = 0; ; i++) {
    let wait = 2000 * 2 ** i;
    try {
      const r = await fetch(url);
      if (r.status === 404) return null;
      if (r.status === 429) wait = Math.max(wait, 1000 * Number(r.headers.get('retry-after') || 0));
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return await r.json();
    } catch (e) { if (i + 1 >= tries) throw e; await new Promise((s) => setTimeout(s, Math.min(wait, 60_000))); }
  }
};

async function listRegistry(since) {
  const out = new Map();
  let cursor = '';
  do {
    const j = await getJson(`${REG}?limit=100${since ? `&updated_since=${since}` : ''}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
    for (const s of j.servers) {
      const at = s._meta?.['io.modelcontextprotocol.registry/official']?.publishedAt ?? '';
      for (const p of s.server.packages ?? []) {
        if (p.registryType === 'npm' && p.identifier && p.version) out.set(`${p.identifier}@${p.version}`, { pkg: p.identifier, version: p.version, publishedAt: at });
      }
    }
    cursor = j.metadata?.nextCursor ?? '';
  } while (cursor);
  return out;
}

async function listNpm() {
  const out = new Map();
  let first;
  for (let from = 0; from < NPM_SEARCH_CAP; from += 250) {
    let j;
    // npm search rate-limits (429): keep what was listed; the registry is the primary source
    try { j = await getJson(`https://registry.npmjs.org/-/v1/search?text=keywords:mcp&size=250&from=${from}`); }
    catch (e) { console.error(`npm search stopped at from=${from}: ${e.message}`); break; }
    if (!j?.objects?.length || j.objects[0].package.name === first) break;
    first ??= j.objects[0].package.name;
    for (const { package: p } of j.objects) out.set(`${p.name}@${p.version}`, { pkg: p.name, version: p.version, publishedAt: p.date ?? '' });
  }
  return out;
}

// ---------- one server version ----------
async function record(v) {
  const meta = await getJson(`https://registry.npmjs.org/${v.pkg.replace('/', '%2f')}/${encodeURIComponent(v.version)}`);
  if (!meta?.dist?.tarball) return { ...v, extract: 'fetch-error', tarballSha256: null, integrityOk: null, tools: [] };
  const r = await fetch(meta.dist.tarball);
  if (!r.ok) throw new Error(`tarball ${r.status}`); // transient: not recorded, retried next run
  if (Number(r.headers.get('content-length') ?? 0) > MAX_TGZ) return { ...v, extract: 'too-large', tarballSha256: null, integrityOk: null, tools: [] };
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > MAX_TGZ) return { ...v, extract: 'too-large', tarballSha256: null, integrityOk: null, tools: [] };
  const sha256 = createHash('sha256').update(buf).digest('hex');
  const [alg, want] = (meta.dist.integrity ?? '').split('-');
  const integrityOk = alg ? createHash(alg).update(buf).digest('base64') === want : null;
  let res;
  try { res = extract(readTar(buf)); } catch { res = { extract: 'parse-error', tools: [] }; }
  return { ...v, tarballSha256: sha256, integrityOk, ...res };
}

const sortKeys = (x) => Array.isArray(x) ? x.map(sortKeys)
  : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortKeys(x[k])])) : x;

async function main() {
  const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
  if (process.argv.includes('--parse')) {
    const { extract: e, tools } = extract(readTar(readFileSync(arg('--parse'))));
    console.log(`${e} ${tools.length}`);
    for (const t of tools) console.log(`${t.name}\t${t.description}\t${t.schemaForm}`);
    return;
  }
  const dir = arg('--dir', 'data/history');
  const date = arg('--date', new Date().toISOString().slice(0, 10));
  const limit = Number(arg('--limit', 3000));
  mkdirSync(dir, { recursive: true });
  // day files are gzipped (one tool-heavy day can pass GitHub's 100 MB file limit); .json still reads
  const todayFile = join(dir, `${date}.json.gz`);
  const days = readdirSync(dir).filter((f) => DAY.test(f)).sort();
  // ponytail: reads every day file to know what is recorded; add a seen-index when this gets slow
  const seen = new Set();
  for (const f of days) for (const k of Object.keys(loadDay(join(dir, f)).versions)) seen.add(k);
  const today = existsSync(todayFile) ? loadDay(todayFile) : { versions: {} };
  const prev = days.filter((f) => f.slice(0, 10) < date).at(-1);
  // While a backlog remains, walk the whole registry; after that only what changed since the last
  // run, overlapping one day so nothing published near midnight is missed (seen dedupes).
  const backlog = prev ? loadDay(join(dir, prev)).budgetLeft : 1;
  const since = backlog > 0 ? '' : new Date(Date.parse(prev.slice(0, 10)) - 864e5).toISOString();

  const [reg, npm] = await Promise.all([listRegistry(since), listNpm()]);
  const all = new Map(reg);
  for (const [k, v] of npm) all.set(k, all.has(k) ? { ...all.get(k), from: ['npm', 'registry'] } : { ...v, from: ['npm'] });
  for (const [k, v] of all) if (!v.from) all.set(k, { ...v, from: ['registry'] });
  const todo = [...all].filter(([k]) => !seen.has(k)).sort((a, b) => b[1].publishedAt.localeCompare(a[1].publishedAt) || a[0].localeCompare(b[0]));
  const take = todo.slice(0, Math.max(0, limit - Object.keys(today.versions).length));

  let failed = 0;
  for (let i = 0; i < take.length; i += PAR) {
    await Promise.all(take.slice(i, i + PAR).map(async ([k, v]) => {
      try { today.versions[k] = await record(v); } catch { failed++; }
    }));
  }
  const out = sortKeys({ date, listed: { registry: reg.size, npm: npm.size }, budgetLeft: todo.length - take.length + failed, versions: today.versions });
  writeFileSync(todayFile, gz(JSON.stringify(out) + '\n', { level: 9 }));
  const counts = {};
  for (const v of Object.values(today.versions)) counts[v.extract] = (counts[v.extract] ?? 0) + 1;
  console.log({ date, listedRegistry: reg.size, listedNpm: npm.size, new: take.length - failed, failed, left: out.budgetLeft, ...counts });
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
