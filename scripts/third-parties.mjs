// Fail on any direct dependency of a Ringo repo that third-parties.md does not list.
// Usage: node scripts/third-parties.mjs [repo-dir ...]   (default: this repo)
import { readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const lab = new URL('..', import.meta.url).pathname;
const listed = new Set(readFileSync(join(lab, 'third-parties.md'), 'utf8').split('\n')
  .map((l) => l.match(/^\| (\S+) \| (\S+) \|/)).filter((m) => m && m[1] !== 'Package').map((m) => `${m[2]}:${m[1]}`));
const dirs = process.argv.slice(2).length ? process.argv.slice(2).map((d) => resolve(d)) : [lab];
const unlisted = dirs.flatMap((dir) => {
  const p = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const repo = basename(dir) === 'lab' || p.name === 'ringosec-lab' ? 'lab' : basename(dir);
  return Object.keys({ ...p.dependencies, ...p.devDependencies }).filter((d) => !listed.has(`${repo}:${d}`)).map((d) => `${repo}: ${d}`);
});
if (unlisted.length) { console.error(`not in third-parties.md:\n  ${unlisted.join('\n  ')}`); process.exit(1); }
console.log(`ok: ${dirs.length} repo(s), every dependency listed`);
