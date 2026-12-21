import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BENCH = new URL('../scripts/reach-bench.mjs', import.meta.url).pathname;
const row = (i, verdict) => ({ repo: 'o/r', pkg: `p${i}`, version: '1.0.0', advisory: 'G', verdict });
const rows = (spec) => spec.flatMap(([n, verdict, label]) => Array.from({ length: n }, () => [verdict, label]))
  .map(([verdict, label], i) => ({ v: row(i, verdict), l: { ...row(i), verdict: undefined, label } }));

function bench(spec, args = [], mutate = (l) => l) {
  const dir = mkdtempSync(join(tmpdir(), 'bench-test-'));
  try {
    const r = rows(spec), labels = join(dir, 'labels.json'), verdicts = join(dir, 'verdicts.json');
    writeFileSync(verdicts, JSON.stringify(r.map((x) => x.v)));
    const l = mutate(r.map((x) => x.l));
    if (l) writeFileSync(labels, JSON.stringify(l));
    return spawnSync(process.execPath, [BENCH, '--labels', labels, '--verdicts', verdicts, '--min-n', '10', '--min-drop-precision', '0.9', '--min-drop-rate', '0.4', ...args], { encoding: 'utf8' });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const GOOD = [[5, 'unreachable', 'unreachable'], [5, 'reachable', 'reachable']];

test('passes when every threshold holds, printing the counts', () => {
  const r = bench(GOOD);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /drop precision 1\.000 \(5 of 5/);
  assert.match(r.stdout, /drop rate 0\.500 \(5 of 10/);
});
test('fails on low drop precision; a label of unsure does not count as unreachable', () => {
  const r = bench([[4, 'unreachable', 'unreachable'], [1, 'unreachable', 'unsure'], [5, 'reachable', 'reachable']]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /drop precision 0\.800 \(4 of 5/);
});
test('fails on low drop rate', () => assert.equal(bench([[3, 'unreachable', 'unreachable'], [7, 'unsure', 'reachable']]).status, 1));
test('fails when nothing was dropped', () => assert.equal(bench([[10, 'unsure', 'reachable']]).status, 1));
test('fails with too few labels', () => assert.equal(bench(GOOD, [], (l) => l.slice(0, 9)).status, 1));
test('fails with no labels file', () => {
  const r = bench(GOOD, [], () => null);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no labels/);
});
test('fails on a duplicate or unmatched label', () => {
  assert.equal(bench(GOOD, [], (l) => [...l, l[0]]).status, 1);
  assert.equal(bench(GOOD, [], (l) => [...l, { ...l[0], pkg: 'nope' }]).status, 1);
});
