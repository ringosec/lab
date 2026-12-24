import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { folderName, readIfExists, registryUrl, tarballUrl } from '../npm-url.mjs';

test('registry address escapes every slash and backslash', () => {
  assert.equal(registryUrl('@acme/mcp', '1.0.0'), 'https://registry.npmjs.org/@acme%2Fmcp/1.0.0');
  assert.equal(registryUrl('plain'), 'https://registry.npmjs.org/plain');
  assert.equal(registryUrl('plain', '1.0.0/../x'), 'https://registry.npmjs.org/plain/1.0.0%2F..%2Fx');
});

test('a name that is not an npm package name is refused, so it cannot leave the folder or the host', () => {
  for (const bad of ['..', '.', '../x', '@a/..', '@a/b/c', 'a\\..\\b', '', 'a?b', 'a#b', '@a', undefined]) {
    assert.throws(() => registryUrl(bad), /package name/, String(bad));
    assert.throws(() => folderName(bad), /package name/, String(bad));
  }
});

test('every name in the published samples is accepted and keeps its folder', () => {
  for (const f of ['sample', 'sample-seed7', 'sample-seed11', 'sample-seed42'])
    for (const { pkg } of JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url), 'utf8')))
      assert.equal(folderName(pkg), pkg.replace('/', '__'));
});

test('a tarball is only fetched from the npm registry over https', () => {
  const ok = 'https://registry.npmjs.org/a/-/a-1.0.0.tgz';
  assert.equal(tarballUrl(ok), ok);
  for (const bad of ['http://registry.npmjs.org/a.tgz', 'https://registry.npmjs.org.evil.test/a.tgz', 'file:///etc/passwd', 'https://evil.test/?registry.npmjs.org'])
    assert.throws(() => tarballUrl(bad), /tarball/);
});

test('a missing file is undefined; any other read error is not hidden', () => {
  assert.equal(readIfExists(() => readFileSync('no-such-file')), undefined);
  assert.throws(() => readIfExists(() => readFileSync('.')), { code: 'EISDIR' });
  assert.throws(() => readIfExists(() => JSON.parse('{')), SyntaxError);
});

test('no script builds a registry address or a folder by replacing only the first slash', () => {
  for (const f of ['history.mjs', 'fetch-tarballs.mjs', 'scripts/quiet-fix-backtest.mjs'])
    assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /\.replace\('\/'/, f);
});
