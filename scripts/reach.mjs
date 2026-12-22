#!/usr/bin/env node
// reach: for each npm advisory on a repo's lockfile, can the repo's own code get to the vulnerable part?
// Spec: .sdlc/intents/reachability-filter/spec.md. Verdicts are reachable | unreachable | unsure, and
// whenever something cannot be followed the answer is unsure.
// Untrusted input: repo files and package tarballs are read and parsed as text, never installed,
// required or run. Tarballs are gunzipped in memory and never written out as files.
// Usage: node scripts/reach.mjs <repo> [--offline] [--cache <dir>] [--out <file.json>]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readTar } from '../history.mjs';
import { analyseRepo, packageOf } from './reach-code.mjs';
import { compare } from './reach-symbols.mjs';

const DEFAULT_CACHE = new URL('../data/reach/cache', import.meta.url).pathname;
const MAX_TGZ = 30 * 2 ** 20;

// ---------- cached HTTP ----------
function store(cache, offline) {
  const read = async (key, fetcher, binary) => {
    const file = join(cache, key);
    if (existsSync(file)) return binary ? readFileSync(file) : JSON.parse(readFileSync(file, 'utf8'));
    if (offline) throw new Error(`offline and not cached: ${key}`);
    const value = await fetcher();
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, binary ? value : JSON.stringify(value));
    return value;
  };
  const get = async (url, init) => {
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) });
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        return res;
      } catch (e) { if (attempt === 3 || /^4\d\d /.test(e.message)) throw e; }
    }
  };
  return { read, get };
}

const safeKey = (s) => {
  if (!/^(@[\w.~-]+\/)?[\w.~-]+$/.test(s) || s.includes('..')) throw new Error(`refusing odd package name or id: ${s}`);
  return s;
};

// ---------- lockfile ----------
export function readLock(repo) {
  const file = ['npm-shrinkwrap.json', 'package-lock.json'].map((f) => join(repo, f)).find((f) => existsSync(f));
  if (!file) throw new Error(`no package-lock.json in ${repo}: only npm lockfiles are supported`);
  const lock = JSON.parse(readFileSync(file, 'utf8'));
  if (!lock.packages) throw new Error(`${basename(file)} is lockfileVersion ${lock.lockfileVersion ?? 1}: only 2 and 3 are supported`);
  const nodes = lock.packages;
  const rootPkg = existsSync(join(repo, 'package.json')) ? JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8')) : {};
  const nameOf = (path) => (path.includes('node_modules/') ? path.slice(path.lastIndexOf('node_modules/') + 13) : null);
  const follow = (path) => (nodes[path]?.link ? nodes[path].resolved : path);
  const lookup = (from, name) => {
    for (let base = from; ; base = base.includes('/') ? base.slice(0, base.lastIndexOf('/')) : '') {
      const candidate = base ? `${base}/node_modules/${name}` : `node_modules/${name}`;
      if (nodes[candidate]) return follow(candidate);
      if (!base) return null;
    }
  };
  const roots = Object.keys(nodes).filter((p) => !p.includes('node_modules'));
  const depsOf = (path) => {
    const n = { ...nodes[path], ...(path === '' ? { dependencies: { ...nodes[''].dependencies, ...rootPkg.dependencies }, devDependencies: { ...nodes[''].devDependencies, ...rootPkg.devDependencies } } : {}) };
    return Object.keys({ ...n.dependencies, ...n.optionalDependencies, ...n.peerDependencies, ...(roots.includes(path) ? n.devDependencies : {}) });
  };
  const parents = new Map();
  for (const path of Object.keys(nodes)) {
    for (const name of depsOf(path)) {
      const child = lookup(path, name);
      if (child !== null) (parents.get(child) ?? parents.set(child, new Set()).get(child)).add(path);
    }
  }
  const installed = new Map(); // "name@version" -> {name, version, paths, aliases}
  for (const [path, n] of Object.entries(nodes)) {
    const alias = nameOf(path);
    if (!alias || n.link || !n.version) continue;
    const name = n.name ?? alias;
    const id = `${name}@${n.version}`;
    if (!installed.has(id)) installed.set(id, { name, version: n.version, paths: [], aliases: new Set(), dev: true });
    const p = installed.get(id);
    p.paths.push(path);
    p.aliases.add(alias);
    p.dev &&= Boolean(n.dev);
  }
  const bins = new Map();
  for (const [path, n] of Object.entries(nodes)) {
    const name = nameOf(path);
    if (!name || !n.bin) continue;
    const list = typeof n.bin === 'string' ? [name.split('/').pop()] : Object.keys(n.bin);
    bins.set(name, [...new Set([...(bins.get(name) ?? []), ...list])]);
  }
  /** Every package that leads to these install paths, and one shortest chain from a root. */
  const ancestors = (paths) => {
    const names = new Set(), next = new Map(), queue = [...paths];
    const seen = new Set(queue);
    let chain = null;
    while (queue.length) {
      const path = queue.shift();
      for (const parent of parents.get(path) ?? []) {
        if (roots.includes(parent)) {
          if (!chain) { chain = []; for (let p = path; p; p = next.get(p)) chain.push(nameOf(p) ?? p); }
          continue;
        }
        if (seen.has(parent)) continue;
        seen.add(parent); next.set(parent, path); queue.push(parent);
        names.add(nameOf(parent) ?? parent);
      }
    }
    return { names, chain: chain ?? [] };
  };
  // An import of `name` in repo code resolves to a copy installed at the root or in a workspace.
  const importable = (path) => roots.some((r) => path === `${r ? `${r}/` : ''}node_modules/${nameOf(path)}`);
  const declared = new Set(roots.flatMap(depsOf));
  return { installed, bins, ancestors, importable, declared, names: new Set(Object.keys(nodes).map(nameOf).filter(Boolean)) };
}

// ---------- OSV ----------
async function alertsFor(installed, http) {
  const key = (p) => `query/${safeKey(p.name)}@${safeKey(p.version.replace(/\+/g, '~'))}.json`;
  const cache = http.cache;
  const missing = [...installed.values()].filter((p) => /^\d/.test(p.version) && !existsSync(join(cache, key(p))));
  for (let i = 0; i < missing.length && !http.offline; i += 500) {
    const batch = missing.slice(i, i + 500);
    const found = batch.map(() => []);
    let pending = batch.map((p, j) => ({ j, query: { package: { name: p.name, ecosystem: 'npm' }, version: p.version } }));
    while (pending.length) {
      const res = await (await http.get('https://api.osv.dev/v1/querybatch', { method: 'POST', body: JSON.stringify({ queries: pending.map((q) => q.query) }) })).json();
      pending = pending.flatMap((q, n) => {
        const r = res.results[n];
        found[q.j].push(...(r.vulns ?? []).map((v) => v.id));
        return r.next_page_token ? [{ j: q.j, query: { ...q.query, page_token: r.next_page_token } }] : [];
      });
    }
    for (let j = 0; j < batch.length; j++) await http.read(key(batch[j]), async () => found[j]);
  }
  const alerts = [];
  for (const p of installed.values()) {
    if (!/^\d/.test(p.version)) continue;
    const ids = await http.read(key(p), async () => { throw new Error(`no advisory data for ${p.name}@${p.version}`); });
    const seen = new Set();
    for (const id of ids) {
      const vuln = await http.read(`vuln/${safeKey(id)}.json`, async () => (await http.get(`https://api.osv.dev/v1/vulns/${id}`)).json());
      // One alert per advisory: OSV can return the same one under several ids.
      if (vuln.withdrawn || [id, ...(vuln.aliases ?? [])].some((a) => seen.has(a))) continue;
      for (const a of [id, ...(vuln.aliases ?? [])]) seen.add(a);
      alerts.push({ ...p, vuln });
    }
  }
  return alerts;
}

const semver = (v) => { const [core, ...pre] = v.split('+')[0].split('-'); return [core.split('.').map(Number), pre.join('-')]; };
export function cmp(a, b) {
  const [x, p] = semver(a), [y, q] = semver(b);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  if (p === q) return 0;
  return !p ? 1 : !q ? -1 : p.localeCompare(q, 'en', { numeric: true });
}

/** The fixed version of the range that holds `version`, and the functions the advisory names. */
function advisoryFacts(vuln, name, version) {
  let fixed = null;
  const listed = new Set();
  for (const a of vuln.affected ?? []) {
    if (a.package?.name !== name || a.package?.ecosystem !== 'npm') continue;
    for (const range of a.ranges ?? []) {
      if (range.type !== 'SEMVER' && range.type !== 'ECOSYSTEM') continue;
      let inside = false;
      for (const e of range.events) {
        if (e.introduced !== undefined) inside = e.introduced === '0' || cmp(version, e.introduced) >= 0;
        else if (e.fixed !== undefined) { if (inside && cmp(version, e.fixed) < 0) fixed = e.fixed; inside &&= cmp(version, e.fixed) < 0; }
        else if (e.last_affected !== undefined) inside &&= cmp(version, e.last_affected) <= 0;
      }
    }
    for (const src of [a.ecosystem_specific, a.database_specific, vuln.database_specific]) {
      for (const f of src?.affected_functions ?? []) listed.add(String(f).replace(/\(.*$/, '').split(/[.#]/).pop());
      for (const i of src?.imports ?? []) for (const f of i.symbols ?? []) listed.add(f.split(/[.#]/).pop());
    }
  }
  return { fixed, listed: [...listed].filter(Boolean) };
}

// ---------- package contents ----------
async function contents(name, version, http) {
  const base = safeKey(name).split('/').pop();
  const tgz = await http.read(`tgz/${name.replace('/', '+')}-${safeKey(version.replace(/\+/g, '~'))}.tgz`, async () => {
    const res = await http.get(`https://registry.npmjs.org/${name}/-/${base}-${version.split('+')[0]}.tgz`);
    if (Number(res.headers.get('content-length')) > MAX_TGZ) throw new Error('tarball too large');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_TGZ) throw new Error('tarball too large');
    return buf;
  }, true);
  const files = new Map();
  for (const f of readTar(tgz)) {
    // The first folder is the archive's own ("package/", or the name); readTar strips only "package/".
    const path = f.name.replace(/^\.\//, '');
    if (path.startsWith('/') || path.split('/').includes('..')) throw new Error(`tarball path escapes: ${f.name}`);
    if (/\.(c|m)?js$|\.json$/.test(path) && !path.includes('node_modules/')) files.set(path, f.data.toString('utf8'));
  }
  if (!files.has('package.json')) {
    const top = [...files.keys()].find((k) => /^[^/]+\/package\.json$/.test(k))?.split('/')[0];
    if (top) return new Map([...files].filter(([k]) => k.startsWith(`${top}/`)).map(([k, v]) => [k.slice(top.length + 1), v]));
  }
  return files;
}

// ---------- verdicts ----------
function judge(alert, repo, lock, symbols) {
  const { names, chain } = lock.ancestors(alert.paths);
  const direct = alert.paths.some(lock.importable);
  const out = (verdict, category, why, at, extra = {}) => ({
    pkg: alert.name, version: alert.version, rule: alert.vuln.id, file: at?.file ?? null, line: at?.line ?? null, verdict, why,
    evidence: { category, summary: alert.vuln.summary ?? null, fixed: alert.fixed, chain: chain.length ? chain : [alert.name], direct: alert.paths.some((p) => [...alert.aliases].some((a) => lock.declared.has(a) && lock.importable(p))), dev: alert.dev, ...extra },
  });
  if (/^MAL-/.test(alert.vuln.id)) return out('unsure', 'malware', 'malicious package: being installed is enough');

  // Only a copy that the repo's own imports can resolve to counts as a direct use.
  const uses = direct ? [...alert.aliases].map((a) => repo.packages.get(a)).filter(Boolean) : [];
  const imports = uses.flatMap((u) => u.imports), refs = uses.flatMap((u) => u.refs), escapes = uses.flatMap((u) => u.escapes);
  const seen = { imports: imports.slice(0, 10).map(({ file, line, spec }) => ({ file, line, spec })) };

  let unknown = null;
  const symbolSets = new Set();
  for (const ref of [...refs, ...imports]) {
    const subpath = ref.spec.slice(packageOf(ref.spec).length + 1);
    const s = symbols(subpath, ref.mode);
    symbolSets.add(s);
    if (ref.path === undefined) { if (!s.known) unknown ??= s.why; continue; }
    // `default` stands for the module value: `import x from 'p'; x.f()` reads export `f`.
    const [head = 'default', second] = ref.path;
    const name = head === 'default' && second !== undefined ? second : head;
    const listed = s.symbolSource === 'advisory' && ref.path.some((p) => s.symbols.has(p));
    if (s.symbols.has(name) || listed || (head === 'default' && s.symbols.has('default'))) {
      return out('reachable', 'symbol-referenced', `references \`${name}\` of ${ref.spec}, which ${s.symbolSource === 'advisory' ? 'the advisory names or which calls it' : 'differs in the fixed version'}`, ref,
        { ...seen, symbols: [...s.symbols].slice(0, 30), symbolSource: s.symbolSource });
    }
    if (!s.known) unknown ??= s.why;
    else if (!s.exports.has(name)) unknown ??= `\`${name}\` is not an export the package analysis found`;
  }
  const info = { ...seen, symbols: [...new Set([...symbolSets].flatMap((s) => [...s.symbols]))].slice(0, 30), symbolSource: [...symbolSets][0]?.symbolSource };

  if (escapes.length) return out('unsure', 'escapes', escapes[0].why, escapes[0], info);
  if (repo.dynamic.length) return out('unsure', 'repo-dynamic-load', `the repo loads modules by computed name (${repo.dynamic[0].what}), which could be this package`, repo.dynamic[0], info);
  for (const alias of new Set([alert.name, ...alert.aliases])) {
    // An import already explains a mention of an imported package, but not a command that runs all of it.
    const m = imports.length ? repo.runs(lock.bins.get(alias) ?? []) : repo.mention(alias, lock.bins.get(alias));
    if (m) return out('unsure', 'mentioned', `${imports.length ? 'imported, and' : 'not imported, but'} ${m}`, null, info);
  }
  for (const parent of names) {
    if (alert.aliases.has(parent)) continue;
    const u = repo.packages.get(parent);
    if (u?.imports.length) return out('unsure', 'via-imported-dependency', `used through ${parent}, which the repo imports`, u.imports[0], info);
    const m = repo.mention(parent, lock.bins.get(parent));
    if (m) return out('unsure', 'via-used-tool', `used through ${parent}: ${m}`, null, info);
  }
  if (imports.length) {
    if (unknown) return out('unsure', 'symbols-unknown', unknown, imports[0], info);
    return out('unreachable', 'symbols-not-referenced', 'imported, but no affected export is referenced', imports[0], info);
  }
  return out('unreachable', 'never-imported', chain.length > 1 ? `no package on the way to it (${chain.slice(0, -1).join(' > ')}) is imported or run by repo code` : 'never imported, named or run by repo code', null, info);
}

/** @returns {Promise<{repo: string, packages: number, sourceFiles: number, unparsed: string[], verdicts: object[]}>} */
export async function reach(repoDir, { cache = DEFAULT_CACHE, offline = false } = {}) {
  const root = resolve(repoDir);
  const http = { ...store(cache, offline), cache, offline };
  const lock = readLock(root);
  const alerts = await alertsFor(lock.installed, http);
  const repo = analyseRepo(root, lock.names);
  const analyses = new Map();
  const symbolsFor = async (alert) => {
    const { fixed, listed } = advisoryFacts(alert.vuln, alert.name, alert.version);
    alert.fixed = fixed;
    const symbolSource = listed.length ? 'advisory' : 'version-diff';
    const id = `${alert.name}@${alert.version}:${fixed}:${listed}`;
    if (!analyses.has(id)) {
      let analysis;
      try {
        const old = await contents(alert.name, alert.version, http);
        const next = fixed && !listed.length ? await contents(alert.name, fixed, http) : null;
        analysis = compare(old, next, { versions: [alert.version, fixed].filter(Boolean), listed });
      } catch (e) {
        const why = `package contents unavailable: ${String(e.message).split('\n')[0]}`;
        analysis = () => ({ known: false, why, symbols: new Set(listed), exports: new Set(listed) });
      }
      const memo = new Map();
      // ponytail: each analysis holds parsed ASTs, so only the last few stay (alerts arrive grouped by
      // package). Keeping all of them ran out of 4 GB of heap on a real repo.
      if (analyses.size >= 4) analyses.delete(analyses.keys().next().value);
      analyses.set(id, (subpath, mode) => {
        const k = `${mode}:${subpath}`;
        if (!memo.has(k)) memo.set(k, { ...analysis(subpath, mode), symbolSource });
        return memo.get(k);
      });
    }
    return analyses.get(id);
  };
  const verdicts = [];
  for (const alert of alerts) {
    // Fetch package contents only for packages the repo imports: nothing else is decided by symbols.
    const imported = [...alert.aliases].some((a) => repo.packages.get(a)?.imports.length) && alert.paths.some(lock.importable);
    let symbols = () => ({ known: false, why: 'not analysed', symbols: new Set(), exports: new Set() });
    if (imported) symbols = await symbolsFor(alert);
    else alert.fixed = advisoryFacts(alert.vuln, alert.name, alert.version).fixed;
    verdicts.push(judge(alert, repo, lock, symbols));
  }
  verdicts.sort((a, b) => `${a.pkg}@${a.version} ${a.rule}`.localeCompare(`${b.pkg}@${b.version} ${b.rule}`));
  return { repo: basename(root), packages: lock.installed.size, sourceFiles: repo.sourceFiles, unparsed: repo.unparsed, verdicts };
}

export const split = (verdicts) => verdicts.reduce((n, v) => ({ ...n, [v.verdict]: n[v.verdict] + 1 }), { reachable: 0, unreachable: 0, unsure: 0 });

async function main(argv) {
  const value = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : undefined; };
  const cache = value('--cache'), outFile = value('--out');
  const offline = argv.includes('--offline');
  const repo = argv.find((a) => !a.startsWith('--'));
  if (!repo) throw new Error('usage: node scripts/reach.mjs <repo> [--offline] [--cache <dir>] [--out <file.json>]');
  const result = await reach(repo, { cache, offline });
  const json = JSON.stringify(result, null, 2);
  if (outFile) writeFileSync(outFile, json);
  else console.log(json);
  console.error(`${result.repo}: ${result.verdicts.length} alerts`, split(result.verdicts));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main(process.argv.slice(2));
