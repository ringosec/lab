#!/usr/bin/env node
// Score reach verdicts against labels written by someone who did not see them.
// Usage: node scripts/reach-bench.mjs --labels <file> --min-n 100 --min-drop-precision 0.9 --min-drop-rate 0.4
//        [--verdicts data/reach/verdicts.json]
// labels: [{repo, pkg, version, advisory, label: "reachable" | "unreachable" | "unsure"}]
import { existsSync, readFileSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const fail = (message) => { console.error(`FAIL: ${message}`); process.exit(1); };

const labelsFile = arg('--labels');
const verdictsFile = arg('--verdicts', new URL('../data/reach/verdicts.json', import.meta.url).pathname);
const [minN, minPrecision, minRate] = ['--min-n', '--min-drop-precision', '--min-drop-rate'].map((k) => Number(arg(k)));
if (!labelsFile || ![minN, minPrecision, minRate].every(Number.isFinite)) fail('usage: --labels <file> --min-n <n> --min-drop-precision <0..1> --min-drop-rate <0..1>');
if (!existsSync(labelsFile)) fail(`no labels: ${labelsFile} does not exist. A reviewer other than the builder writes it over data/reach/alerts.json (format at the top of this script)`);
if (!existsSync(verdictsFile)) fail(`no verdicts: ${verdictsFile} does not exist. Run: node scripts/reach-pick.mjs --rerun`);

const key = (x) => `${x.repo} ${x.pkg}@${x.version} ${x.advisory}`;
const verdicts = new Map(JSON.parse(readFileSync(verdictsFile, 'utf8')).map((v) => [key(v), v.verdict]));
const labels = JSON.parse(readFileSync(labelsFile, 'utf8'));
const seen = new Set();
for (const l of labels) {
  if (!['reachable', 'unreachable', 'unsure'].includes(l.label)) fail(`bad label "${l.label}" for ${key(l)}`);
  if (!verdicts.has(key(l))) fail(`label matches no verdict: ${key(l)}`);
  if (seen.has(key(l))) fail(`labelled twice: ${key(l)}`);
  seen.add(key(l));
}

const count = (xs, f) => xs.filter(f).length;
const all = [...verdicts.values()];
const dropped = labels.filter((l) => verdicts.get(key(l)) === 'unreachable');
const right = count(dropped, (l) => l.label === 'unreachable');
const drops = count(all, (v) => v === 'unreachable');
const precision = dropped.length ? right / dropped.length : 0;
const rate = all.length ? drops / all.length : 0;

console.log(`verdicts ${all.length}: reachable ${count(all, (v) => v === 'reachable')}, unreachable ${drops}, unsure ${count(all, (v) => v === 'unsure')}`);
console.log(`labels ${labels.length} (need ${minN})`);
for (const v of ['reachable', 'unreachable', 'unsure']) {
  const of = labels.filter((l) => verdicts.get(key(l)) === v);
  console.log(`  called ${v}: ${of.length}, labelled ${['reachable', 'unreachable', 'unsure'].map((x) => `${x} ${count(of, (l) => l.label === x)}`).join(', ')}`);
}
console.log(`drop precision ${precision.toFixed(3)} (${right} of ${dropped.length} labelled alerts we called unreachable are; need ${minPrecision})`);
console.log(`drop rate ${rate.toFixed(3)} (${drops} of ${all.length} alerts called unreachable; need ${minRate})`);
for (const l of dropped.filter((x) => x.label !== 'unreachable')) console.log(`  wrongly dropped (labelled ${l.label}): ${key(l)}`);

const missed = [];
if (labels.length < minN) missed.push(`too few labels: ${labels.length} < ${minN}`);
if (!dropped.length) missed.push('no labelled alert was called unreachable, so drop precision is unmeasured');
else if (precision < minPrecision) missed.push(`drop precision below ${minPrecision}`);
if (rate < minRate) missed.push(`drop rate below ${minRate}`);
if (missed.length) fail(missed.join('; '));
console.log('ok');
