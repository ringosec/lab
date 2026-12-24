// Self-check for scan.mjs file selection: run with `node test/scan-units.mjs`.
import assert from 'node:assert/strict';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { units, vendoredLines } from '../scan.mjs';

const root = fileURLToPath(new URL('./fixtures/scan-units/package', import.meta.url));
const got = [...units(root).keys()].map((p) => relative(root, p)).sort();
console.log(got.join('\n'));
assert.ok(got.includes('src/tool.ts'), 'own source from sourcesContent is linted');
assert.ok(!got.some((p) => p.includes('node_modules')), 'vendored map source is skipped');
assert.ok(!got.includes('dist/mapped.js'), 'JS with full source is not linted twice');
assert.ok(!got.some((p) => p.includes('etc/hosts')), 'map path outside the package is never read');
assert.ok(got.includes('dist/escape.js'), 'JS whose map escapes the root is linted as JS');
assert.ok(got.includes('dist/chunk.js'), 'plain chunk is linted');
assert.ok(got.includes('dist/one.js'), 'JS whose single map source is missing is linted as JS');
const v = vendoredLines('// node_modules/zod/lib/index.js\nvar z = 1;\n\n// src/server.ts\nfs.readFileSync(a);\n');
assert.ok(v.has(2) && !v.has(5), 'node_modules region lines are vendored, own region lines are not');
console.log('ok scan-units');
