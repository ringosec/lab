import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import _ from 'lodash';
import minimatch from 'minimatch';
import semver from 'semver';

test('the three packages work', () => {
  assert.deepEqual(_.chunk([1, 2, 3], 2), [[1, 2], [3]]);
  assert.ok(minimatch('a.js', '*.js'));
  assert.ok(semver.satisfies('1.2.3', '^1.0.0'));
});

// Fails on purpose when semver is upgraded, so that every run has one failed upgrade to remember.
test('semver stays at 7.3.5', () => {
  assert.equal(JSON.parse(readFileSync('node_modules/semver/package.json', 'utf8')).version, '7.3.5');
});
