// Seeded sample for MalSkillBench -> data/bench/malskill-sample.json (+ sparse-checkout list on stdout).
// Wild-malicious = every WILD_LABEL skill whose directory is in the public release; benign = equal-size seeded sample.
// usage: node bench/malskill-sample.mjs <names-of-malware-dirs.txt> <names-of-benign-dirs.txt> <inventory.txt> [--seed 7]
import { readFileSync, writeFileSync } from 'node:fs';
// Never sample or check out: endpoint protection (Sophos) classified these as malware on a dev machine, 2026-12-22.
const BLOCKED = new Set(['moltbookagent']);
const [malF, benF, invF] = process.argv.slice(2);
const seed0 = Number(process.argv[process.argv.indexOf('--seed') + 1] || 7);
const lines = (f) => readFileSync(f, 'utf8').split('\n').filter(Boolean);
const mal = new Set(lines(malF));
const wildAll = lines(invF).map((l) => l.match(/^WILD_LABEL\s+(B\d+)\s+(.+?)\s{2,}(.+?)\s+<-\s+(.+?)\s*$/)).filter(Boolean).map((m) => m[3].trim());
const wild = wildAll.filter((n) => mal.has(n));
// same LCG shuffle as sample.mjs
let seed = seed0; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const ben = lines(benF).sort();
for (let i = ben.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ben[i], ben[j]] = [ben[j], ben[i]]; }
const out = { seed: seed0, wildListed: wildAll.length, wildReleased: wild.length, benignPool: ben.length,
  blocked: wild.filter((n) => BLOCKED.has(n)), malicious: wild.filter((n) => !BLOCKED.has(n)), benign: ben.slice(0, wild.length) };
writeFileSync('data/bench/malskill-sample.json', JSON.stringify(out, null, 1));
console.log({ ...out, malicious: out.malicious.length, benign: out.benign.length });
