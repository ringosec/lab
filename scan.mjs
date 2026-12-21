// Lint each extracted package's own source with the MCP taint rules -> data/findings.json
// usage: node scan.mjs [--sample data/sample-seed42.json] [--out data/findings.json]
// Without --sample it reads data/fetched.json (fetch-tarballs.mjs). Untrusted files are read, never run.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const JS = /\.(m|c)?js$/;
const TS = /\.(m|c)?tsx?$/;
const DTS = /\.d\.(m|c)?ts$/;
const VENDOR = /(^|[\\/])node_modules[\\/]/;
const WRAPPERS = /__commonJS\(|__esm\(|\/\*\*\*\/ \(|function\s*\(\s*module\s*,\s*exports/g;
const read = (p) => readFileSync(p, 'utf8');
const stem = (p) => basename(p).replace(/\.[^.]+$/, '');
const walk = (d, a = []) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p, a); else if (e.isFile()) a.push(p);
  }
  return a;
};
const inside = (root, p) => p === root || p.startsWith(root + sep);

function loadMap(js, text) {
  const url = text.match(/\/\/# sourceMappingURL=(\S+)\s*$/)?.[1];
  if (!url) return null;
  try {
    if (url.startsWith('data:')) return JSON.parse(Buffer.from(url.split(',')[1], 'base64').toString('utf8'));
    const p = resolve(dirname(js), url);
    return existsSync(p) ? JSON.parse(read(p)) : null;
  } catch { return null; }
}

// esbuild/tsup chunks mark each inlined module with a `// <path>` comment. Lines under a
// `// node_modules/...` marker are vendored, not the author's code.
export function vendoredLines(text) {
  const bad = new Set();
  let vendored = false;
  text.split('\n').forEach((l, i) => {
    const m = l.match(/^\/\/ ((?:\.\.\/)*[\w@.\-/]+\.(?:m|c)?[jt]sx?)$/);
    if (m) vendored = VENDOR.test(m[1]);
    if (vendored) bad.add(i + 1);
  });
  return bad;
}

// The files to lint for one package, as Map<path, text>. Prefer the author's source over dist:
// shipped .ts, then a source map's sourcesContent (or its sources when shipped), then a 1:1
// compiled file. Vendored sources and big multi-module bundles with no way back are dropped.
export function units(root) {
  const all = walk(root);
  const own = all.filter((p) => TS.test(p) && !DTS.test(p) && !VENDOR.test(relative(root, p)));
  const ownStems = new Set(own.map(stem));
  const out = new Map();
  const add = (p, text) => { if (!VENDOR.test(relative(root, p)) && !out.has(p)) out.set(p, text); };
  for (const p of own) add(p, read(p));
  for (const js of all.filter((p) => JS.test(p) && !p.endsWith('.min.js'))) {
    if (ownStems.has(stem(js))) continue; // compiled twin of a shipped .ts
    const text = read(js);
    const map = loadMap(js, text);
    if (map?.sources?.length) {
      const srcs = map.sources.map((s, i) => ({ p: resolve(dirname(js), map.sourceRoot ?? '', s), text: map.sourcesContent?.[i] }));
      const mine = srcs.filter((s) => !VENDOR.test(s.p));
      // A map is untrusted: read a listed source only when it sits inside the package.
      for (const s of mine) if (s.text == null && inside(root, s.p) && existsSync(s.p)) s.text = read(s.p);
      if (mine.length && mine.every((s) => s.text != null)) {
        // ESLint skips paths outside its cwd, so a source above the package root is placed under it.
        for (const s of mine) add(inside(root, s.p) ? s.p : join(root, '__src__', relative(root, s.p).replace(/^(\.\.[\\/])+/, '')), s.text);
        continue;
      }
      if (srcs.length === 1 && !mine.length) continue; // compiled from a vendored module
      if (srcs.length === 1) { add(js, text); continue; } // 1:1 compiled output, source not shipped
    }
    if (text.length > 200_000 && (text.match(WRAPPERS) ?? []).length > 1) continue; // bundle, no way back
    add(js, text);
  }
  return out;
}

async function main() {
  const { ESLint } = await import('eslint');
  const argv = process.argv.slice(2);
  const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
  const ROOT = new URL('../ringo-untrusted/', import.meta.url).pathname;
  // data/private/aliases.json (gitignored) maps a redacted sample name to its real package.
  const aliases = existsSync('data/private/aliases.json') ? JSON.parse(read('data/private/aliases.json')) : {};
  const sample = arg('--sample');
  const pkgs = sample
    ? JSON.parse(read(sample)).map((s) => ({ pkg: s.pkg, dir: ROOT + (aliases[s.pkg] ?? s.pkg).replace('/', '__') }))
    : JSON.parse(read('data/fetched.json')).filter((f) => f.ok);
  const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: new URL('eslint.config.mjs', import.meta.url).pathname });
  const out = [];
  for (const f of pkgs) {
    const root = join(f.dir, 'package');
    if (!existsSync(root)) { out.push({ pkg: f.pkg, error: 'not extracted' }); continue; }
    try {
      const findings = [];
      const files = units(root);
      for (const [p, text] of files) {
        const [r] = await eslint.lintText(text, { filePath: p });
        const vendored = JS.test(p) ? vendoredLines(text) : new Set();
        for (const m of r?.messages ?? []) {
          if (m.ruleId?.startsWith('mcp-sdk-security/') && !vendored.has(m.line)) findings.push({ rule: m.ruleId, file: relative(f.dir, p), line: m.line, msg: m.message.slice(0, 160) });
        }
      }
      out.push({ pkg: f.pkg, files: files.size, findings });
    } catch (e) { out.push({ pkg: f.pkg, error: String(e.message).slice(0, 120) }); }
  }
  // Guard: a scan that linted nothing is broken, not clean.
  if (out.reduce((a, o) => a + (o.files ?? 0), 0) === 0) throw new Error('scan linted 0 files');
  writeFileSync(arg('--out', 'data/findings.json'), JSON.stringify(out, null, 1));
  const byRule = {};
  for (const o of out) for (const m of o.findings ?? []) byRule[m.rule] = (byRule[m.rule] ?? 0) + 1;
  console.log({ scanned: out.length, files: out.reduce((a, o) => a + (o.files ?? 0), 0), errors: out.filter((o) => o.error).map((o) => `${o.pkg}: ${o.error}`),
    withFindings: out.filter((o) => o.findings?.length).length, findings: out.reduce((a, o) => a + (o.findings?.length ?? 0), 0) });
  console.log(byRule);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
