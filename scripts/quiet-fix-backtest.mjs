#!/usr/bin/env node
// Quiet-fix backtest. Two modes:
//   collect <workdir>  fetch registry docs, OSV, tarballs (curl only; never installed or executed), diff, notes
//   score   <workdir>  split by package, pick threshold on train half, report on held-out half
// Only text signals available at publish time are used: tarball diff vs previous version,
// CHANGELOG lines added in that diff, GitHub release body (if published within 6h of npm publish).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const [mode, work] = process.argv.slice(2);
const IN = new URL('../data/bench/advisory-lag.json', import.meta.url).pathname;
const OUT = new URL('../data/bench/quiet-fix-backtest.json', import.meta.url).pathname;
const YEAR = '2026';
const sha = (s) => createHash('sha1').update(s).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ghToken = () => execFileSync('gh', ['auth', 'token']).toString().trim();

// ---------- heuristic (the thing being measured) ----------
const STRONG = /\b(security|cve-\d|ghsa-|vulnerab\w*|redos|prototype[- ]pollution|path[- ]traversal|directory[- ]traversal|injection|xss|ssrf|cross-site|denial of service|exploit\w*)\b/gi;
const WEAK = /\b(sanitiz\w*|sanitis\w*|escap(e|es|ed|ing)|untrusted|malicious|bypass|unsafe|traversal)\b/gi;
const CATS = {
  validation: /\b(validate\w*|assert\w*|isValid\w*|allowlist|whitelist|blacklist|denylist|allowed\w*|forbidden|invalid)\b/i,
  escaping: /(escape\w*|encodeURI\w*|htmlEncode|sanitiz\w*|\.replace\(\s*\/)/i,
  regex: /(new RegExp|RegExp\(|\.test\(|\.match\(|\.exec\()/,
  path: /(path\.(join|resolve|normalize|relative)|\.\.\/|realpath|basename|startsWith\()/,
  url: /(new URL\(|url\.parse|\.hostname|\.origin|\.protocol|localhost|127\.0\.0|redirect)/i,
  proto: /(__proto__|hasOwnProperty|Object\.create\(null\)|\bconstructor\b|\bprototype\b)/,
};
export function score(r) {
  const s = r.signals;
  const strong = (s.notes.match(STRONG) || []).length;
  const weak = (s.notes.match(WEAK) || []).length;
  const noteScore = Math.min(strong, 2) * 3 + Math.min(weak, 2);
  const diffScore = Object.values(s.cats).filter((n) => n > 0).length; // categories touched by added lines
  const small = r.bump === 'patch' && s.changed_lines > 0 && s.changed_lines <= 200 ? 1 : 0;
  return noteScore + Math.min(diffScore, 3) + small;
}

// ---------- helpers ----------
async function getJson(url, opts) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, opts);
      if (res.status === 404) return null;
      if (res.ok) return await res.json();
    } catch {}
    await sleep(1000 * (i + 1));
  }
  return undefined;
}
const semverCmp = (a, b) => { const p = (v) => v.split(/[-+]/)[0].split('.').map(Number); const x = p(a), y = p(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return (x[i] || 0) - (y[i] || 0); return 0; };
const bumpOf = (prev, v) => { const x = prev.split('.').map(Number), y = v.split('-')[0].split('.').map(Number); return x[0] !== y[0] ? 'major' : x[1] !== y[1] ? 'minor' : 'patch'; };
const encName = (n) => n.replace('/', '%2f');

async function osvFixed(pkg) {
  const fixed = new Set(); let token;
  do {
    const res = await fetch('https://api.osv.dev/v1/query', { method: 'POST', body: JSON.stringify({ package: { name: pkg, ecosystem: 'npm' }, ...(token ? { page_token: token } : {}) }) });
    if (!res.ok) return null;
    const j = await res.json();
    for (const v of j.vulns || []) for (const a of v.affected || []) if (a.package?.name === pkg) for (const rg of a.ranges || []) for (const e of rg.events || []) if (e.fixed) fixed.add(e.fixed);
    token = j.next_page_token;
  } while (token);
  return fixed;
}

function fetchTarball(url, dest) {
  execFileSync('curl', ['-fsSL', '--max-time', '120', '--max-filesize', '30000000', '-o', dest, url], { stdio: 'ignore' });
}
function extract(tgz, dir) {
  mkdirSync(dir, { recursive: true });
  execFileSync('tar', ['-xzf', tgz, '-C', dir, '--no-same-owner', '--no-same-permissions'], { stdio: 'ignore' });
}
function diffSignals(a, b) {
  let out = '';
  try { out = execFileSync('diff', ['-ruN', '-x', 'node_modules', '-x', '*.map', '-x', '*.min.js', '-x', '*.lock', '-x', 'package-lock.json', a, b], { maxBuffer: 256e6 }).toString(); }
  catch (e) { if (e.status === 1) out = e.stdout.toString(); else return null; }
  const cats = Object.fromEntries(Object.keys(CATS).map((k) => [k, 0]));
  let added = 0, removed = 0, file = '', changelog = [];
  const files = new Set();
  for (const line of out.split('\n')) {
    if (line.startsWith('+++ ')) { file = line.slice(4).split('\t')[0]; files.add(file); continue; }
    if (line.startsWith('--- ')) continue;
    const isCode = /\.(m?js|cjs|ts|tsx|jsx|json)$/.test(file) && !/package\.json$/.test(file);
    const isLog = /(change|history|release|news)[^/]*\.(md|txt)$/i.test(file);
    if (line[0] === '+') { added++; if (isLog && changelog.join('').length < 3000) changelog.push(line.slice(1)); if (isCode && !/^\+\s*(\/\/|\*|\/\*)/.test(line)) for (const [k, re] of Object.entries(CATS)) if (re.test(line)) cats[k]++; }
    else if (line[0] === '-') removed++;
  }
  return { added, removed, changed_lines: added + removed, files_changed: files.size, cats, changelog: changelog.join('\n').slice(0, 3000) };
}

const releaseCache = new Map();
async function ghReleases(repo, tok) {
  if (releaseCache.has(repo)) return releaseCache.get(repo);
  const all = [];
  for (let page = 1; page <= 3; page++) {
    const r = await getJson(`https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`, { headers: { authorization: `Bearer ${tok}`, accept: 'application/vnd.github+json' } });
    if (!r || !r.length) break;
    all.push(...r);
    if (r[r.length - 1].published_at < `${YEAR}-01-01`) break;
    await sleep(200);
  }
  releaseCache.set(repo, all);
  return all;
}
const repoOf = (doc) => { const u = typeof doc.repository === 'string' ? doc.repository : doc.repository?.url; const m = u && u.match(/github\.com[/:]([^/]+\/[^/.#]+)/); return m ? m[1] : null; };

// ---------- collect ----------
async function collect() {
  mkdirSync(work, { recursive: true });
  const tok = ghToken();
  const src = JSON.parse(readFileSync(IN, 'utf8')).rows.ghsa;
  const byPkg = new Map();
  for (const g of src) { if (!byPkg.has(g.package)) byPkg.set(g.package, []); byPkg.get(g.package).push(g); }
  const rows = []; const skipped = [];
  const [k, n] = (process.env.SHARD || '0/1').split('/').map(Number);
  const cachePath = join(work, `rows-${k}.json`);
  const seenPkgs = new Set();
  for (const f of readdirSync(work).filter((f) => /^rows-.*\.json$/.test(f))) { const d = JSON.parse(readFileSync(join(work, f), 'utf8')); for (const x of d.rows.concat(d.skipped)) seenPkgs.add(x.package); if (f === `rows-${k}.json`) { rows.push(...d.rows); skipped.push(...d.skipped); } }
  let idx = -1;

  for (const [pkg, advs] of byPkg) {
    idx++;
    if (seenPkgs.has(pkg) || idx % n !== k) continue;
    console.error('pkg', pkg);
    const doc = await getJson(`https://registry.npmjs.org/${encName(pkg)}`);
    if (!doc) { skipped.push({ package: pkg, why: 'registry doc unavailable' }); continue; }
    const fixed = await osvFixed(pkg);
    if (!fixed) { skipped.push({ package: pkg, why: 'osv unavailable' }); continue; }
    const times = doc.time || {};
    const stable = Object.keys(doc.versions).filter((v) => /^\d+\.\d+\.\d+$/.test(v) && times[v]).sort((a, b) => times[a] < times[b] ? -1 : 1);
    const prevOf = (v) => { const i = stable.indexOf(v); return i > 0 ? stable[i - 1] : null; };
    const repo = repoOf(doc);
    const rel = repo ? await ghReleases(repo, tok) : [];
    const advFixedVersions = new Set(advs.map((a) => a.fixed_version));
    // positives: dedupe by fixed version (one release can fix several advisories; keep earliest advisory)
    const pos = new Map();
    for (const a of advs) { const k = a.fixed_version; if (!pos.has(k) || a.advisory_published < pos.get(k).advisory_published) pos.set(k, a); }
    const cands = [...pos.values()].map((a) => ({ label: 'positive', version: a.fixed_version, ghsa: a.id, advisory_published: a.advisory_published }));
    const negPool = stable.filter((v) => times[v].startsWith(YEAR) && !fixed.has(v) && !advFixedVersions.has(v) && prevOf(v))
      .sort((a, b) => sha(pkg + a) < sha(pkg + b) ? -1 : 1);
    for (const v of negPool.slice(0, 3)) cands.push({ label: 'negative', version: v });

    for (const c of cands) {
      const v = c.version, prev = prevOf(v);
      if (doc.versions[v]?.dist?.unpackedSize > 15e6 || doc.versions[prev]?.dist?.unpackedSize > 15e6) { skipped.push({ package: pkg, version: v, why: 'unpacked size > 15MB' }); continue; }
      if (!doc.versions[v] || !prev) { skipped.push({ package: pkg, version: v, why: 'no previous stable version or not in registry' }); continue; }
      const base = join(work, sha(pkg + v).slice(0, 10));
      let sig;
      try {
        for (const x of [prev, v]) { const t = join(base, x + '.tgz'); mkdirSync(base, { recursive: true }); fetchTarball(doc.versions[x].dist.tarball, t); extract(t, join(base, x)); }
        sig = diffSignals(join(base, prev), join(base, v));
      } catch (e) { skipped.push({ package: pkg, version: v, why: 'tarball fetch/extract failed' }); rmSync(base, { recursive: true, force: true }); continue; }
      rmSync(base, { recursive: true, force: true }); // extracted files and tarballs removed; only parsed signals are kept
      if (!sig) { skipped.push({ package: pkg, version: v, why: 'diff failed' }); continue; }
      const tags = [`v${v}`, v, `${pkg}@${v}`, `${pkg.split('/').pop()}@${v}`, `${pkg.split('/').pop()}-v${v}`];
      const r = rel.find((x) => tags.includes(x.tag_name));
      let ghNotes = '', ghNotesUsed = false;
      if (r?.published_at && Date.parse(r.published_at) <= Date.parse(times[v]) + 6 * 3600e3) { ghNotes = (r.name || '') + '\n' + (r.body || ''); ghNotesUsed = true; }
      rows.push({
        package: pkg, version: v, prev_version: prev, label: c.label, ghsa: c.ghsa || null,
        publish_time: times[v], advisory_published: c.advisory_published || null,
        lead_hours: c.advisory_published ? +((Date.parse(c.advisory_published) - Date.parse(times[v])) / 3600e3).toFixed(2) : null,
        bump: bumpOf(prev, v), github_notes_available: ghNotesUsed, changelog_in_diff: !!sig.changelog,
        signals: { notes: (ghNotes + '\n' + sig.changelog).slice(0, 8000), cats: sig.cats, changed_lines: sig.changed_lines, added: sig.added, removed: sig.removed, files_changed: sig.files_changed },
      });
    }
    writeFileSync(cachePath, JSON.stringify({ rows, skipped }));
    await sleep(300);
  }
  writeFileSync(cachePath, JSON.stringify({ rows, skipped }));
  console.error('rows', rows.length, 'skipped', skipped.length);
}

// ---------- score ----------
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function metrics(rs, t) {
  let tp = 0, fp = 0, fn = 0, tn = 0; const leads = [];
  for (const r of rs) { const flag = r.score >= t; if (r.label === 'positive') { if (flag) { tp++; leads.push(r.lead_hours); } else fn++; } else if (flag) fp++; else tn++; }
  const precision = tp + fp ? tp / (tp + fp) : null, recall = tp + fn ? tp / (tp + fn) : null;
  const f1 = precision && recall ? 2 * precision * recall / (precision + recall) : 0;
  return { threshold: t, tp, fp, fn, tn, precision, recall, f1, flagged_positives_with_lead: leads.length, median_lead_hours: median(leads), min_lead_hours: leads.length ? Math.min(...leads) : null };
}
function scoreMode() {
  const rows = [], skipped = [];
  for (const f of readdirSync(work).filter((f) => /^rows-.*\.json$/.test(f))) { const d = JSON.parse(readFileSync(join(work, f), 'utf8')); rows.push(...d.rows); skipped.push(...d.skipped); }
  for (const r of rows) r.score = score(r);
  const pkgs = [...new Set(rows.map((r) => r.package))].sort((a, b) => sha(a) < sha(b) ? -1 : 1);
  const half = new Map(pkgs.map((p, i) => [p, i % 2 ? 'test' : 'train']));
  for (const r of rows) r.split = half.get(r.package);
  const train = rows.filter((r) => r.split === 'train'), test = rows.filter((r) => r.split === 'test');
  let best = null;
  for (let t = 1; t <= 12; t++) { const m = metrics(train, t); if (!best || m.f1 > best.f1 || (m.f1 === best.f1 && t > best.threshold)) best = m; }
  const count = (rs) => ({ positives: rs.filter((r) => r.label === 'positive').length, negatives: rs.filter((r) => r.label === 'negative').length, packages: new Set(rs.map((r) => r.package)).size });
  const summary = {
    note: 'threshold chosen on train half only (max F1, ties to higher threshold); headline numbers are the held-out test half',
    n: { all: count(rows), train: count(train), test: count(test) },
    chosen_threshold: best.threshold, train: best, test: metrics(test, best.threshold),
    positives_without_github_notes_pct: +(100 * rows.filter((r) => r.label === 'positive' && !r.github_notes_available).length / Math.max(1, rows.filter((r) => r.label === 'positive').length)).toFixed(1),
    base_rate_test_positive_pct: +(100 * count(test).positives / Math.max(1, test.length)).toFixed(1),
    skipped: skipped.length,
  };
  const method = ['Positives: GHSA fixed-version releases from data/bench/advisory-lag.json (rows.ghsa), one per package+fixed version (earliest advisory). Negatives: up to 3 other stable releases in 2026 of the same package, deterministic by sha1, excluding any version that is a fixed event of any OSV npm advisory for that package (OSV query by package, all pages).', 'Signals at publish time: diff of registry tarballs vs previous stable version (curl + tar + diff only, nothing installed or executed), CHANGELOG lines added in that diff, GitHub release body when published within 6h of npm publish. Commit messages are not used.', 'Score = notes keywords (strong x3 cap 2, weak x1 cap 2) + categories touched by added code lines (validation, escaping, regex, path, url, prototype; cap 3) + 1 for patch bump with <=200 changed lines. Flag when score >= threshold.', 'Split 50/50 by package (sha1 order alternating). Lead = advisory published minus npm publish time of the fixed version, for flagged positives.'];
  writeFileSync(OUT, JSON.stringify({ measured_on: new Date().toISOString().slice(0, 10), method, summary, skipped_detail: skipped, rows: rows.map((r) => ({ ...r, signals: { ...r.signals, notes: r.signals.notes.slice(0, 600) } })) }, null, 1) + '\n');
  console.log(JSON.stringify(summary, null, 1));
}

if (mode === 'collect') await collect(); else if (mode === 'score') scoreMode(); else console.error('usage: quiet-fix-backtest.mjs collect|score <workdir>');
