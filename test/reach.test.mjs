// Offline: every test writes its own repo, OSV cache and package tarballs. All packages are made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { reach } from '../scripts/reach.mjs';

const tar = (files) => gzipSync(Buffer.concat([...Object.entries(files).flatMap(([name, text]) => {
  const body = Buffer.from(text), h = Buffer.alloc(512);
  h.write(`package/${name}`, 0);
  h.write(body.length.toString(8).padStart(11, '0'), 124);
  h.write('0', 156);
  return [h, body, Buffer.alloc((512 - (body.length % 512)) % 512)];
}), Buffer.alloc(1024)]));

const put = (root, files) => {
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), typeof text === 'string' || Buffer.isBuffer(text) ? text : JSON.stringify(text));
  }
};

const V1 = `function helper(s) { return s; }
function bad(s) { return helper(s); }
function good() { return 1; }
module.exports = { bad, good };
`;
const V2 = V1.replace('return s; }', 'return String(s); }');

/**
 * @param src repo files
 * @param o.deps root dependencies; o.lock extra lock entries; o.vuln advisory overrides; o.pkgs tarball contents by version
 */
async function run(src, o = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'reach-test-'));
  try {
    const repo = join(dir, 'repo'), cache = join(dir, 'cache');
    const deps = o.deps ?? { lib: '^1.0.0' };
    const packages = { '': { name: 'app', dependencies: deps }, 'node_modules/lib': { version: '1.0.0' }, ...o.lock };
    put(repo, { 'package.json': { name: 'app', dependencies: deps, ...o.pkg }, 'package-lock.json': { lockfileVersion: 3, packages }, ...src });
    const vuln = { id: 'GHSA-test', summary: 'x', affected: [{ package: { ecosystem: 'npm', name: 'lib' }, ranges: [{ type: 'SEMVER', events: [{ introduced: '0' }, { fixed: '1.0.1' }] }] }], ...o.vuln };
    const cached = {};
    for (const [key, p] of Object.entries(packages)) if (key) cached[`query/${key.split('node_modules/').pop()}@${p.version}.json`] = key.endsWith('node_modules/lib') ? [vuln.id] : [];
    for (const [v, files] of Object.entries(o.pkgs ?? { '1.0.0': { 'index.js': V1 }, '1.0.1': { 'index.js': V2 } }))
      cached[`tgz/lib-${v}.tgz`] = tar({ 'package.json': JSON.stringify({ name: 'lib', version: v }), ...files });
    put(cache, { [`vuln/${vuln.id}.json`]: vuln, ...cached });
    return (await reach(repo, { cache, offline: true })).verdicts;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const one = async (src, o) => { const v = await run(src, o); assert.equal(v.length, 1); return v[0]; };
const is = (v, verdict) => assert.equal(v.verdict, verdict, `${v.verdict}: ${v.why}`);

test('import of a vulnerable symbol is reachable, with file and line', async () => {
  const v = await one({ 'src/a.mjs': "import { bad } from 'lib';\n\nbad('x');\n" });
  is(v, 'reachable');
  assert.deepEqual([v.file, v.line, v.rule, v.pkg], ['src/a.mjs', 3, 'GHSA-test', 'lib']);
});

test('require: vulnerable member is reachable', async () => is(await one({ 'a.js': "const lib = require('lib');\nlib.bad(1);" }), 'reachable'));
test('require: destructured and aliased member is reachable', async () => is(await one({ 'a.js': "const { bad: b } = require('lib');\nconst c = b;\nc(1);" }), 'reachable'));
test('only unaffected symbols used is unreachable', async () => is(await one({ 'a.js': "const lib = require('lib');\nlib.good();" }), 'unreachable'));
test('never imported is unreachable', async () => is(await one({ 'a.js': 'console.log(1);' }), 'unreachable'));

test('a change in an internal file marks the export that calls it', async () => {
  const pkgs = {
    '1.0.0': { 'index.js': "const outer = require('./outer');\nconst good = () => 1;\nmodule.exports = { outer, good };", 'outer.js': "const h = require('./h');\nmodule.exports = (s) => h(s);", 'h.js': 'module.exports = (s) => s;' },
    '1.0.1': { 'index.js': "const outer = require('./outer');\nconst good = () => 1;\nmodule.exports = { outer, good };", 'outer.js': "const h = require('./h');\nmodule.exports = (s) => h(s);", 'h.js': 'module.exports = (s) => String(s);' },
  };
  is(await one({ 'a.js': "require('lib').outer(1);" }, { pkgs }), 'reachable');
  is(await one({ 'a.js': "require('lib').good();" }, { pkgs }), 'unreachable');
});

test('re-export one level: CommonJS', async () => {
  const v = await one({ 'u.js': "module.exports = require('lib');", 'a.js': "const u = require('./u');\nu.bad(1);" });
  is(v, 'reachable');
  assert.equal(v.file, 'a.js');
});
test('re-export one level: ESM and TypeScript', async () => is(await one({ 'u.ts': "export { bad as run } from 'lib';", 'a.ts': "import { run } from './u.js';\nrun<string>(1);" }), 'reachable'));
test('re-export: unaffected symbol through the wrapper is unreachable', async () => is(await one({ 'u.js': "export * from 'lib';", 'a.js': "import { good } from './u';\ngood();" }), 'unreachable'));
test('re-export two levels is unsure', async () => is(await one({ 'u.js': "module.exports = require('lib');", 'w.js': "module.exports = require('./u');", 'a.js': "require('./w').bad(1);" }), 'unsure'));
test('re-export nothing in the repo imports is unsure', async () => is(await one({ 'u.js': "module.exports = require('lib');" }), 'unsure'));

test('dynamic member access is unsure', async () => is(await one({ 'a.js': "const lib = require('lib');\nlib[process.argv[2]]();" }), 'unsure'));
test('require(variable) is unsure even when the package is never named', async () => is(await one({ 'a.js': 'const x = require(process.env.X);' }), 'unsure'));
test('import(variable) is unsure', async () => is(await one({ 'a.mjs': 'await import(process.env.X);' }), 'unsure'));
test('import of a relative template is not dynamic package access', async () => is(await one({ 'a.mjs': 'await import(`./locales/${process.env.L}.js`);' }), 'unreachable'));
test('namespace spread is unsure', async () => is(await one({ 'a.js': "import * as l from 'lib';\nexport const all = { ...l };" }), 'unsure'));
test('passing the module to other code is unsure', async () => is(await one({ 'a.js': "const lib = require('lib');\nregister(lib);" }), 'unsure'));
test('a type-only import is not a use', async () => is(await one({ 'a.ts': "import type { T } from 'lib';\nexport const x: T = 1;" }), 'unreachable'));
test('a file that does not parse but names the package is unsure', async () => is(await one({ 'a.js': "const lib = require('lib'); <<<<<<< HEAD" }), 'unsure'));

const viaDep = { deps: { parent: '1.0.0' }, lock: { 'node_modules/parent': { version: '1.0.0', dependencies: { lib: '1' } } } };
test('transitive dependency of an imported package is unsure', async () => is(await one({ 'a.js': "require('parent')();" }, viaDep), 'unsure'));
test('transitive dependency of a package never imported is unreachable', async () => {
  const v = await one({ 'a.js': '1;' }, viaDep);
  is(v, 'unreachable');
  assert.deepEqual(v.evidence.chain, ['parent', 'lib']);
});
test('transitive dependency of a tool run from a script is unsure', async () => {
  const o = { ...viaDep, pkg: { scripts: { build: 'par build' } } };
  o.lock = { 'node_modules/parent': { version: '1.0.0', bin: { par: 'x.js' }, dependencies: { lib: '1' } } };
  is(await one({ 'a.js': '1;' }, o), 'unsure');
});
test('a package named in a config file is unsure', async () => is(await one({ '.apprc': '{ "plugins": ["lib"] }' }), 'unsure'));

test('no known symbol (no fixed version) is unsure', async () => {
  const vuln = { affected: [{ package: { ecosystem: 'npm', name: 'lib' }, ranges: [{ type: 'SEMVER', events: [{ introduced: '0' }] }] }] };
  is(await one({ 'a.js': "require('lib').good();" }, { vuln }), 'unsure');
});
test('no known symbol (fix changes no JavaScript) is unsure', async () => is(await one({ 'a.js': "require('lib').good();" }, { pkgs: { '1.0.0': { 'index.js': V1 }, '1.0.1': { 'index.js': V1 } } }), 'unsure'));
test('no known symbol (a module-level statement changed) is unsure', async () => is(await one({ 'a.js': "require('lib').good();" }, { pkgs: { '1.0.0': { 'index.js': V1 }, '1.0.1': { 'index.js': `${V1}Object.freeze(module.exports);` } } }), 'unsure'));
test('a name the package analysis does not know is unsure', async () => is(await one({ 'a.js': "require('lib').mystery();" }), 'unsure'));
test('a malware advisory is never unreachable', async () => is(await one({ 'a.js': '1;' }, { vuln: { id: 'MAL-test' } }), 'unsure'));

test("the advisory's listed functions are used when present", async () => {
  const affected = [{ package: { ecosystem: 'npm', name: 'lib' }, ecosystem_specific: { affected_functions: ['lib.good'] }, ranges: [{ type: 'SEMVER', events: [{ introduced: '0' }, { fixed: '1.0.1' }] }] }];
  const v = await one({ 'a.js': "require('lib').good();" }, { vuln: { affected } });
  is(v, 'reachable');
  assert.equal(v.evidence.symbolSource, 'advisory');
});

test('offline with no cached advisory data fails instead of reporting no alerts', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'reach-test-'));
  try {
    put(dir, { 'package.json': {}, 'package-lock.json': { lockfileVersion: 3, packages: { '': {}, 'node_modules/lib': { version: '1.0.0' } } } });
    await assert.rejects(reach(dir, { cache: join(dir, 'none'), offline: true }), /offline/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a changed function the package calls while loading is never unreachable', async () => {
  const load = (body) => ({ 'index.js': `function helper(s) { return ${body}; }\nconst table = helper('x');\nfunction good() { return 1; }\nfunction bad() { return table; }\nmodule.exports = { bad, good };\n` });
  is(await one({ 'a.js': "require('lib').good();" }, { pkgs: { '1.0.0': load('s'), '1.0.1': load('String(s)') } }), 'unsure');
});

test('an imported package whose command also runs from a script is unsure', async () => {
  const o = { lock: { 'node_modules/lib': { version: '1.0.0', bin: { libc: 'x.js' } } }, pkg: { scripts: { build: 'libc build' } } };
  is(await one({ 'a.js': "require('lib').good();" }, o), 'unsure');
});

test('a listed advisory function that cannot be tied to an export is unsure', async () => {
  const affected = [{ package: { ecosystem: 'npm', name: 'lib' }, ecosystem_specific: { affected_functions: ['lib.Client.request'] }, ranges: [{ type: 'SEMVER', events: [{ introduced: '0' }, { fixed: '1.0.1' }] }] }];
  is(await one({ 'a.js': "require('lib').good();" }, { vuln: { affected } }), 'unsure');
});

test('a value assigned to an exported variable is followed', async () => {
  const v = await one({ 'u.mjs': "import * as l from 'lib';\nexport let api;\napi = l;\n", 'a.mjs': "import { api } from './u.mjs';\napi.bad(1);\n" });
  is(v, 'reachable');
});

test('a changed function no export visibly reaches keeps the package unsure', async () => {
  const pkg = (body) => ({ 'index.js': `const table = {};\nfunction hidden(s) { return ${body}; }\nfunction install() { table.h = hidden; }\nfunction run(s) { return table.h(s) + shown(s); }\nfunction shown(s) { return ${body}; }\nfunction good() { return 1; }\nmodule.exports = { run, good };\n` });
  is(await one({ 'a.js': "require('lib').good();" }, { pkgs: { '1.0.0': pkg('s'), '1.0.1': pkg('String(s)') } }), 'unsure');
});

test('a name that collects too many values stops growing and keeps the package unsure', async () => {
  const v = await one({ 'a.js': "let n = require('lib');\nn = n.p; n = n.q; n = n.r;\n" });
  is(v, 'unsure');
  assert.match(v.why, /too many values/);
});
