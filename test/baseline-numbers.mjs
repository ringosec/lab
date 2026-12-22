// The baseline published in edge.md, recomputed from the committed snapshot and sample. Counts only:
// the snapshot holds text from untrusted servers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const sample = JSON.parse(read('data/sample-seed42.json'));
const { servers } = JSON.parse(read('snapshots/2026-12-21/tools.json'));
const text = read('edge.md').replace(/\s+/g, ' ');

const published = (re) => {
  const m = text.match(re);
  assert.ok(m, `edge.md no longer says ${re}`);
  return m.slice(1).map((n) => Number(n.replaceAll(',', '')));
};
const all = Object.values(servers);
const count = (status) => all.filter((s) => s.status === status).length;

assert.deepEqual(Object.keys(servers).sort(), sample.map((s) => s.pkg).sort(), 'snapshot and sample differ');
assert.deepEqual(
  published(/\*\*([\d,]+) of ([\d,]+) servers answered `tools\/list`, ([\d,]+) tools\.\*\*/),
  [count('ok'), all.length, all.reduce((n, s) => n + (s.tools?.length ?? 0), 0)], 'answered, sampled, tools');
assert.deepEqual(
  published(/The other (\d+): (\d+) exit on start .*?, (\d+) failed to install, (\d+) timed out twice at 60 s, (\d+) rejected `initialize`, (\d+) has no bin or main/),
  [all.length - count('ok'), ...['exit', 'install-failed', 'timeout', 'init-error', 'no-entry'].map(count)],
  'not answering: total, exit, install failed, timeout, init error, no entry');

// "59 of 200 had a newer npm version" does not fully reproduce. The snapshot has no `latest` for a
// failed install: 58 differ from the sampled version, 5 are unknown. All three figures are pinned.
const newer = sample.filter((s) => servers[s.pkg].version && servers[s.pkg].version !== s.version).length;
const unknown = all.filter((s) => !s.version).length;
assert.deepEqual(
  [...published(/(\d+) of (\d+) servers had an npm `latest` newer/), newer, unknown],
  [59, all.length, 58, 5], 'newer version: published, sampled, in data, unknown');

console.log('baseline numbers match edge.md');
console.log(`NOT VERIFIED: edge.md says 59 had a newer version; committed data shows ${newer}, with ${unknown} unknown`);
