// Strict precision of hand-verified findings: tp / n, where `unclear` counts against.
// Exits 1 when precision, sample size or a must-find package falls short.
// usage: node check-precision.mjs <verdicts.json> [--min-strict 0.5] [--min-n 20] [--must-find a,b]
//        [--findings data/findings.json]
//        [--keep v.json] [--drop v.json --min-dropped N] [--baseline-findings data/findings.json]
// --keep fails if any `tp` in v.json is no longer reported; --drop counts its `fp`s now gone.
import { readFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
const verdicts = JSON.parse(readFileSync(argv[0], 'utf8'));
const findings = JSON.parse(readFileSync(arg('findings', 'data/findings.json'), 'utf8'));
const minStrict = Number(arg('min-strict', '0.5'));
const minN = Number(arg('min-n', '20'));
const mustFind = arg('must-find', '').split(',').filter(Boolean);

const baseline = JSON.parse(readFileSync(arg('baseline-findings', 'data/findings.json'), 'utf8'));
const reported = (v) =>
  baseline.some((s) => s.pkg === v.pkg && s.findings?.some((f) => f.rule === v.rule && f.file === v.file && f.line === v.line));
const load = (k, verdict) => (arg(k) ? JSON.parse(readFileSync(arg(k), 'utf8')).filter((v) => v.verdict === verdict) : []);
const kept = load('keep', 'tp').filter(reported);
const lost = load('keep', 'tp').filter((v) => !reported(v));
const dropped = load('drop', 'fp').filter((v) => !reported(v)).length;
const minDropped = Number(arg('min-dropped', '0'));

const n = verdicts.length;
const tp = verdicts.filter((v) => v.verdict === 'tp').length;
const strict = n ? tp / n : 0;
const byRule = {};
for (const v of verdicts) {
  const r = (byRule[v.rule] ??= { tp: 0, fp: 0, unclear: 0 });
  r[v.verdict] = (r[v.verdict] ?? 0) + 1;
}
const missing = mustFind.filter((p) => !findings.some((f) => f.pkg === p && f.findings?.length));

console.log({ n, tp, strict: Number(strict.toFixed(3)), byRule, missing, keptTp: kept.length, lostTp: lost.length, droppedFp: dropped });
const fails = [
  n < minN && `n ${n} < ${minN}`,
  strict < minStrict && `strict precision ${strict.toFixed(3)} < ${minStrict}`,
  missing.length && `not found: ${missing.join(', ')}`,
  lost.length && `true positives no longer reported: ${lost.map((v) => `${v.pkg} ${v.file}:${v.line}`).join(', ')}`,
  dropped < minDropped && `false positives dropped ${dropped} < ${minDropped}`,
].filter(Boolean);
if (fails.length) {
  console.error(`FAIL: ${fails.join('; ')}`);
  process.exit(1);
}
console.log('PASS');
