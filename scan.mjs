// Lint each extracted package with our published security plugins -> data/findings.json
import { readFileSync, writeFileSync } from 'node:fs';
// R4: a bundle is not the author's code. ponytail: skipped, not mapped back through its source map;
// map back if recall on the 42/200 that ship maps turns out to matter.
const WRAPPERS = /__commonJS\(|__esm\(|\/\*\*\*\/ \(|function\s*\(\s*module\s*,\s*exports/g;
const bundled = (file) => {
  const text = readFileSync(file, 'utf8');
  return /\/\/# sourceMappingURL=/.test(text) || (text.length > 200_000 && (text.match(WRAPPERS) ?? []).length > 1);
};
import { ESLint } from 'eslint';
const fetched = JSON.parse(readFileSync('data/fetched.json', 'utf8')).filter((f) => f.ok);
const eslint = new ESLint({ cwd: new URL('../ringo-untrusted/', import.meta.url).pathname, overrideConfigFile: new URL('eslint.config.mjs', import.meta.url).pathname, errorOnUnmatchedPattern: false });
const out = [];
for (const f of fetched) {
  try {
    const r = (await eslint.lintFiles([`${f.dir}/package/**/*.{js,mjs,cjs}`])).filter((x) => !bundled(x.filePath));
    const msgs = r.flatMap((x) => x.messages.filter((m) => m.ruleId).map((m) => ({ rule: m.ruleId, file: x.filePath.replace(f.dir + '/', ''), line: m.line })));
    out.push({ pkg: f.pkg, files: r.length, findings: msgs });
  } catch (e) { out.push({ pkg: f.pkg, error: String(e.message).slice(0, 120) }); }
}
// Guard: a scan that linted nothing is broken, not clean (ESLint skips files outside cwd).
if (out.reduce((a, o) => a + (o.files ?? 0), 0) === 0) throw new Error('scan linted 0 files');
writeFileSync('data/findings.json', JSON.stringify(out, null, 1));
const byRule = {}; for (const o of out) for (const m of o.findings ?? []) byRule[m.rule] = (byRule[m.rule] ?? 0) + 1;
console.log({ scanned: out.length, errors: out.filter((o) => o.error).length, withFindings: out.filter((o) => o.findings?.length).length });
console.log(Object.entries(byRule).sort((a, b) => b[1] - a[1]).slice(0, 25));
