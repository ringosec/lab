#!/usr/bin/env node
// Picks the benchmark set: public npm repos with at least 5 advisories, then runs reach on each.
//   node scripts/reach-pick.mjs --seed 42 --n 30     pick anew
//   node scripts/reach-pick.mjs --rerun              same repos at the recorded commits
// Writes data/reach/repos.json (seed, queries, repos, why others were skipped), alerts.json (what a
// labeller reads: no verdicts, in seeded random order, so labelling the first N is a fair sample)
// and verdicts.json (kept apart from the labeller, and out of git: per-repo findings stay private).
// Repos are shallow-cloned one at a time into a temp folder, only read, and deleted.
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { split } from './reach.mjs';

const REACH = new URL('./reach.mjs', import.meta.url).pathname;
const DIR = new URL('../data/reach/', import.meta.url).pathname;
const MIN_ALERTS = 5;
const LANGUAGES = ['JavaScript', 'TypeScript'];
const STARS = ['10..99', '100..999', '1000..9999'];

export function shuffle(xs, seed) {
  // mulberry32: small, seeded, good enough to order a list.
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export function outputs(rows, seed) {
  const alerts = [], verdicts = [];
  for (const { repo, verdicts: found } of rows) {
    for (const v of found) {
      const id = { repo, pkg: v.pkg, version: v.version, advisory: v.rule };
      const { summary, fixed, chain, direct, dev } = v.evidence;
      alerts.push({ ...id, summary, fixed, chain, direct, dev });
      verdicts.push({ ...id, verdict: v.verdict, why: v.why, file: v.file, line: v.line, evidence: v.evidence });
    }
  }
  return { alerts: shuffle(alerts, seed), verdicts };
}

const git = (cwd, ...args) => execFileSync('git', ['-c', 'core.symlinks=false', ...args], {
  cwd, stdio: ['ignore', 'pipe', 'pipe'], timeout: 180_000, maxBuffer: 2 ** 20,
  env: { ...process.env, GIT_LFS_SKIP_SMUDGE: '1', GIT_TERMINAL_PROMPT: '0' },
}).toString().trim();

/**
 * reach() in a child process. Parsed packages and source stay in memory, and over twenty repos that ran
 * out of heap; a child gives it all back, and one repo that dies is one skipped repo, not a lost run.
 */
export async function isolated(repo, { offline = false, heapMb = 4096 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'reach-out-'));
  const out = join(dir, 'out.json');
  try {
    await promisify(execFile)(process.execPath, [`--max-old-space-size=${heapMb}`, REACH, repo, '--out', out, ...(offline ? ['--offline'] : [])], { maxBuffer: 2 ** 25, timeout: 1_800_000 });
    return JSON.parse(readFileSync(out, 'utf8'));
  } catch (e) {
    const line = String(e.stderr ?? '').split('\n').find((l) => /^(\w*Error\b.*:|FATAL ERROR:)/.test(l));
    throw new Error(line?.replace(/^\w*Error(?: \[\w+\])?: /, '') ?? `reach ran out of memory or was killed (${e.signal ?? e.code})`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Clone at `sha` (or the default branch head), run reach, delete the clone. */
async function analyse(full, sha) {
  const dir = mkdtempSync(join(tmpdir(), 'reach-repo-'));
  try {
    git(dir, 'init', '-q', '--template='); // empty template: the clone gets no hooks
    git(dir, 'fetch', '-q', '--depth', '1', '--no-tags', `https://github.com/${full}.git`, sha ?? 'HEAD');
    git(dir, 'checkout', '-q', 'FETCH_HEAD');
    return { sha: git(dir, 'rev-parse', 'HEAD'), result: await isolated(dir) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Alert count from the root lockfile alone, so repos below the bar are never cloned. */
async function precount(full) {
  const res = await fetch(`https://raw.githubusercontent.com/${full}/HEAD/package-lock.json`, { signal: AbortSignal.timeout(60_000) });
  if (res.status === 404) return { skip: 'no root package-lock.json' };
  if (!res.ok) throw new Error(`raw.githubusercontent answered ${res.status}: stopping rather than skipping repos at random`);
  const dir = mkdtempSync(join(tmpdir(), 'reach-lock-'));
  try {
    writeFileSync(join(dir, 'package-lock.json'), await res.text());
    const { verdicts } = await isolated(dir);
    return verdicts.length >= MIN_ALERTS ? { alerts: verdicts.length } : { skip: `${verdicts.length} advisories` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function candidates(seed) {
  const pages = shuffle([1, 2, 3, 4, 5, 6, 7, 8], seed);
  const queries = [], found = [];
  for (const language of LANGUAGES) {
    for (const stars of STARS) {
      const q = `language:${language} stars:${stars} fork:false archived:false size:<50000 pushed:>2025-01-01`;
      const page = pages[queries.length % pages.length];
      queries.push({ q, page });
      const out = execFileSync('gh', ['api', '-X', 'GET', 'search/repositories', '-f', `q=${q}`, '-F', 'per_page=100', '-F', `page=${page}`, '--jq', '.items[].full_name'], { maxBuffer: 2 ** 24 });
      found.push(...out.toString().split('\n').filter(Boolean));
    }
  }
  return { queries, pool: shuffle([...new Set(found)].sort(), seed) };
}

const save = (name, value) => writeFileSync(join(DIR, name), `${JSON.stringify(value, null, 1)}\n`);

async function main(argv) {
  const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? Number(argv[i + 1]) : d; };
  const rerun = argv.includes('--rerun');
  const previous = rerun ? JSON.parse(readFileSync(join(DIR, 'repos.json'), 'utf8')) : null;
  const seed = previous?.seed ?? arg('--seed', 42), n = arg('--n', 30);
  const { queries, pool } = previous ? { queries: previous.queries, pool: previous.repos.map((r) => r.repo) } : candidates(seed);
  const repos = [], rows = [], skipped = previous?.skipped ?? [];
  mkdirSync(DIR, { recursive: true });
  for (const full of pool) {
    if (repos.length >= (previous ? pool.length : n)) break;
    if (!/^[\w.-]+\/[\w.-]+$/.test(full)) continue;
    let done;
    try {
      if (!previous) {
        const pre = await precount(full);
        if (pre.skip) { skipped.push({ repo: full, why: pre.skip }); continue; }
      }
      done = await analyse(full, previous?.repos.find((r) => r.repo === full).sha);
    } catch (e) {
      // A rerun must reproduce the set, and a network or rate-limit error must not reshape it.
      if (previous || /raw\.githubusercontent|fetch failed|rate limit|offline|api\.osv\.dev/i.test(e.message)) throw e;
      skipped.push({ repo: full, why: String(e.message).split('\n')[0].slice(0, 160) });
      continue;
    }
    const { sha, result } = done;
    if (result.verdicts.length < MIN_ALERTS) { skipped.push({ repo: full, why: `${result.verdicts.length} advisories at ${sha}` }); continue; }
    repos.push({ repo: full, sha, alerts: result.verdicts.length, packages: result.packages, sourceFiles: result.sourceFiles, unparsed: result.unparsed.length });
    rows.push({ repo: full, verdicts: result.verdicts });
    console.error(`${repos.length}/${n} ${full}: ${result.verdicts.length} alerts`, split(result.verdicts));
    const { alerts, verdicts } = outputs(rows, seed);
    save('repos.json', { seed, minAlerts: MIN_ALERTS, picked: previous?.picked ?? new Date().toISOString().slice(0, 10), queries, poolSize: previous?.poolSize ?? pool.length, repos, skipped });
    save('alerts.json', alerts);
    save('verdicts.json', verdicts);
  }
  const all = rows.flatMap((r) => r.verdicts);
  console.error(`${repos.length} repos, ${all.length} alerts`, split(all));
  if (repos.length < (previous ? pool.length : n)) { console.error(`only ${repos.length} qualifying repos in the pool`); process.exitCode = 1; }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main(process.argv.slice(2));
