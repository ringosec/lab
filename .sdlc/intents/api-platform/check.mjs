// The Check for this spec: exits non-zero unless openapi.yaml passes the ruleset with no errors
// AND fixtures/bad.yaml makes every ringo-* rule fire. Run from this folder: `node check.mjs`.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const lint = (file) => {
  try {
    return JSON.parse(execFileSync('npx', ['-y', '@stoplight/spectral-cli@6.17.1', 'lint', '-q', '-r', 'spectral.yaml', '-f', 'json', file], { encoding: 'utf8' }) || '[]');
  } catch (e) { // spectral exits 1 when it finds errors; any other exit is a crash, not a pass
    if (e.status !== 1) throw new Error(`spectral crashed on ${file}: ${e.stderr}`);
    return JSON.parse(e.stdout);
  }
};

const rules = [...readFileSync('spectral.yaml', 'utf8').matchAll(/^  (ringo-[a-z0-9-]+):/gm)].map((m) => m[1]);
const good = lint('openapi.yaml').filter((r) => r.severity === 0);
const fired = new Set(lint('fixtures/bad.yaml').map((r) => r.code));
const silent = rules.filter((r) => !fired.has(r));

for (const r of good) console.error(`openapi.yaml ${r.path.join('.')}: ${r.code} ${r.message}`);
for (const r of silent) console.error(`fixtures/bad.yaml: ${r} never fired`);
console.log(`${rules.length} rules; sample errors ${good.length}; rules not proven to fire ${silent.length}`);
process.exit(good.length || silent.length || !rules.length ? 1 : 0);
