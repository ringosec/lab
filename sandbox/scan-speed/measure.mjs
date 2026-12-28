// node measure.mjs <repo checkout> <old scan checkout> <new scan checkout> [rounds] [path]
// Runs the scan three ways on the same checkout and prints counts only, never a finding.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { availableParallelism, freemem, tmpdir, totalmem } from 'node:os';
import { join, resolve } from 'node:path';

const [repo, before, after] = process.argv.slice(2, 5).map((p) => resolve(p));
const rounds = Number(process.argv[5] ?? 3), path = process.argv[6] ?? '.';
const TEST_FILE = /(^|\/)__tests__\/|\.(test|spec)\.[cm]?[jt]sx?$/; // as in src/engine.mjs at 71ab13e
const sha = execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const out = join(mkdtempSync(join(tmpdir(), 'speed-')), 'out');

const status = (pid, key) => {
  try { return Number(new RegExp(`^${key}:\\s+(\\d+)`, 'm').exec(readFileSync(`/proc/${pid}/status`, 'utf8'))?.[1] ?? 0); }
  catch { return 0; }
};

async function run(scan, changedOnly) {
  const env = {
    ...process.env, GITHUB_WORKSPACE: repo, GITHUB_SHA: sha, GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: out,
    GITHUB_EVENT_NAME: 'pull_request', INPUT_PATH: path, 'INPUT_FAIL-ON': 'none', 'INPUT_CHANGED-ONLY': String(changedOnly),
  };
  const start = performance.now();
  const child = spawn(process.execPath, [join(scan, 'dist/index.mjs')], { env, cwd: repo });
  let log = '', kb = 0, threads = 0;
  child.stdout.on('data', (d) => { log += d; });
  child.stderr.on('data', (d) => { log += d; });
  const poll = setInterval(() => {
    kb = Math.max(kb, status(child.pid, 'VmHWM'));
    threads = Math.max(threads, status(child.pid, 'Threads'));
  }, 100);
  const code = await new Promise((done) => child.on('close', done));
  clearInterval(poll);
  const ms = Math.round(performance.now() - start);
  if (code !== 0) throw new Error(`the scan ended with code ${code}`);
  if (/changed-only: all files were scanned/.test(log)) throw new Error('changed-only did not apply');
  const { results } = JSON.parse(readFileSync(join(repo, 'ringosec.sarif'), 'utf8')).runs[0];
  const findings = results.map((r) => {
    const { artifactLocation, region } = r.locations[0].physicalLocation;
    return { rule: r.ruleId, uri: artifactLocation.uri, key: JSON.stringify([r.ruleId, artifactLocation.uri, region]) };
  });
  return { ms, mb: Math.round(kb / 1024), osThreads: threads, findings };
}

// In one list and not in the other; a finding listed twice counts twice.
function differences(a, b) {
  const count = new Map();
  for (const f of a) count.set(f.key, (count.get(f.key) ?? 0) + 1);
  for (const f of b) count.set(f.key, (count.get(f.key) ?? 0) - 1);
  const by = new Map([...a, ...b].map((f) => [f.key, f]));
  return [...count].filter(([, n]) => n).flatMap(([key, n]) => Array(Math.abs(n)).fill({ ...by.get(key), side: n > 0 ? 'before' : 'after' }));
}

const ways = { before: [before, false], threads: [after, false], changedOnly: [after, true] };
const runs = { before: [], threads: [], changedOnly: [] };
const freeMb = Math.round(freemem() / 2 ** 20);
for (let i = 0; i < rounds; i++) for (const [name, way] of Object.entries(ways)) runs[name].push(await run(...way));

const median = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];
const diff = differences(runs.before[0].findings, runs.threads[0].findings);
const other = diff.filter((f) => !TEST_FILE.test(f.uri));
const otherByRule = {};
for (const f of other) otherByRule[`${f.side} ${f.rule}`] = (otherByRule[`${f.side} ${f.rule}`] ?? 0) + 1;
console.log(JSON.stringify({
  cores: availableParallelism(), totalMb: Math.round(totalmem() / 2 ** 20), freeMb,
  beforeMs: median(runs.before.map((r) => r.ms)), threadsMs: median(runs.threads.map((r) => r.ms)), changedOnlyMs: median(runs.changedOnly.map((r) => r.ms)),
  each: Object.fromEntries(Object.entries(runs).map(([k, v]) => [k, v.map(({ findings, ...r }) => ({ ...r, findings: findings.length }))])),
  // The same scan three times must give the same list.
  unsteady: Object.values(runs).reduce((n, v) => n + v.slice(1).reduce((m, r) => m + differences(v[0].findings, r.findings).length, 0), 0),
  testFileDifferences: diff.length - other.length, otherDifferences: other.length, otherByRule,
}));
