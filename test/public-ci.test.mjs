// check-public-ci.sh must see a trigger however it is written, in .yml and .yaml, and not trip on a mention.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../check-public-ci.sh', import.meta.url));
const root = fileURLToPath(new URL('..', import.meta.url));
const check = (cwd) => spawnSync('sh', [script], { cwd, encoding: 'utf8', timeout: 30_000 });
const planted = (text, file = 'w.yml') => {
  const dir = mkdtempSync(join(tmpdir(), 'public-ci-'));
  try {
    mkdirSync(join(dir, '.github/workflows'), { recursive: true });
    writeFileSync(join(dir, '.github/workflows', file), text);
    return check(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
const JOB = 'jobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n';
const SECRET = `${JOB}        env:\n          KEY: \${{ secrets.KEY }}\n`;

const forms = (event) => ({
  block: `on:\n  push:\n  ${event}:\n`,
  'block with a comment between': `on:\n  push:\n# note\n  ${event}:\n`,
  inline: `on: ${event}\n`,
  'inline list': `on: [push, ${event}]\n`,
  'list over lines': `on: [\n  push,\n  ${event}\n]\n`,
  dashes: `on:\n  - push\n  - ${event}\n`,
  'dashes at the margin': `on:\n- push\n- ${event}\n`,
  'inline map': `on: { push: {}, ${event}: { branches: [main] } }\n`,
  'quoted key and value': `"on": ['push', "${event}"]\n`,
  'windows line ends': `on:\r\n  ${event}:\r\n`,
});

for (const [form, on] of Object.entries(forms('pull_request_target'))) {
  test(`pull_request_target is refused: ${form}`, () => {
    const r = planted(on + JOB);
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /w\.yml: pull_request_target/);
  });
}

for (const [form, on] of Object.entries(forms('pull_request'))) {
  test(`pull_request is refused with a secret and allowed without: ${form}`, () => {
    const r = planted(on + SECRET);
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /w\.yml: secrets in a PR-triggered workflow/);
    assert.equal(planted(on + JOB).status, 0);
  });
}

test('.yaml files are checked too', () => {
  assert.equal(planted(`on: pull_request_target\n${JOB}`, 'w.yaml').status, 1);
});

test('a mention that is no trigger passes', () => {
  for (const on of [
    '# no pull_request or pull_request_target here\non: push # never pull_request\n',
    'on:\n  # pull_request: is left out\n  push:\n',
  ]) assert.equal(planted(on + SECRET).status, 0);
  assert.equal(planted(`on: push\n${SECRET}      - if: github.event_name != 'pull_request'\n        run: echo hi\n`).status, 0);
});

test("today's workflows pass", () => {
  const r = check(root);
  assert.equal(r.status, 0, r.stderr);
});
