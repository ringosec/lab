// Run the existing oracle (eslint.config.mjs = eslint-plugin-mcp-sdk-security recommended) over the sampled
// MalSkillBench skills. Static parse only: ESLint reads files, nothing from the benchmark is executed or installed.
// -> data/bench/malskill-findings.json
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ESLint } from 'eslint';
const ROOT = new URL('../../ringo-untrusted/', import.meta.url).pathname;
const DS = ROOT + 'benchmarks/malskillbench/Dataset/Skills/';
const sample = JSON.parse(readFileSync('data/bench/malskill-sample.json', 'utf8'));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(join(d, e.name))) : [join(d, e.name)]);
// same bundle guard as scan.mjs
const WRAPPERS = /__commonJS\(|__esm\(|\/\*\*\*\/ \(|function\s*\(\s*module\s*,\s*exports/g;
const bundled = (t) => /\/\/# sourceMappingURL=/.test(t) || (t.length > 200_000 && (t.match(WRAPPERS) ?? []).length > 1);
const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: new URL('../eslint.config.mjs', import.meta.url).pathname, errorOnUnmatchedPattern: false });
const out = [];
for (const [label, kind, names] of [['malicious', 'malware', sample.malicious], ['benign', 'benign', sample.benign]]) {
  for (const name of names) {
    const files = walk(DS + kind + '/' + name);
    const js = files.filter((f) => /\.(js|mjs|cjs)$/.test(f)), ts = files.filter((f) => /\.(ts|tsx|mts|cts)$/.test(f));
    const rec = { skill: name, label, jsFiles: js.length, tsFiles: ts.length, parsed: 0, parseErrors: 0, bundledSkipped: 0, findings: [] };
    try {
      for (const f of js) { console.error(f.replace(DS, ''));
        const r = (await eslint.lintFiles([f]))[0];
        if (bundled(readFileSync(r.filePath, 'utf8'))) { rec.bundledSkipped++; continue; }
        if (r.messages.some((m) => m.fatal)) { rec.parseErrors++; continue; }
        rec.parsed++;
        for (const m of r.messages) if (m.ruleId) rec.findings.push({ rule: m.ruleId, file: r.filePath.replace(DS, ''), line: m.line });
      }
    } catch (e) { rec.error = String(e.message).slice(0, 120); }
    out.push(rec);
  }
}
writeFileSync('data/bench/malskill-findings.json', JSON.stringify(out, null, 1));
console.log({ skills: out.length, withJs: out.filter((r) => r.jsFiles).length, parsedSkills: out.filter((r) => r.parsed).length, errors: out.filter((r) => r.error).length });
