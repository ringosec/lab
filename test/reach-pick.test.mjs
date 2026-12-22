import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { shuffle, outputs, isolated } from '../scripts/reach-pick.mjs';

test('the same seed gives the same order, another seed another', () => {
  const xs = Array.from({ length: 50 }, (_, i) => i);
  assert.deepEqual(shuffle(xs, 7), shuffle(xs, 7));
  assert.notDeepEqual(shuffle(xs, 7), shuffle(xs, 8));
  assert.deepEqual([...shuffle(xs, 7)].sort((a, b) => a - b), xs);
});

test('the alerts file a labeller reads carries no verdict or evidence', () => {
  const v = { pkg: 'p', version: '1', rule: 'G', verdict: 'unsure', why: 'w', file: 'f', line: 1, evidence: { summary: 's', fixed: '2', chain: ['p'], dev: false, direct: true } };
  const { alerts, verdicts } = outputs([{ repo: 'o/r', verdicts: [v] }], 1);
  assert.deepEqual(alerts, [{ repo: 'o/r', pkg: 'p', version: '1', advisory: 'G', summary: 's', fixed: '2', chain: ['p'], direct: true, dev: false }]);
  assert.equal(verdicts[0].verdict, 'unsure');
  assert.equal(verdicts[0].advisory, 'G');
});

test('each repo is analysed in its own process, so one that runs out of memory does not end the run', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'reach-pick-'));
  try {
    await assert.rejects(isolated(dir), /no package-lock\.json/);
    writeFileSync(join(dir, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages: { '': {} } }));
    assert.deepEqual((await isolated(dir, { offline: true })).verdicts, []);
    // Far too little heap to even start: the child dies, this process reports it and carries on.
    await assert.rejects(isolated(dir, { offline: true, heapMb: 2 }), /out of memory|heap/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
