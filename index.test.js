import assert from 'node:assert/strict';
import { test } from 'node:test';
import _ from 'lodash';
import minimatch from 'minimatch';
import semver from 'semver';

test('the three packages work', () => {
  assert.deepEqual(_.chunk([1, 2, 3], 2), [[1, 2], [3]]);
  assert.ok(minimatch('a.js', '*.js'));
  assert.ok(semver.satisfies('1.2.3', '^1.0.0'));
});
