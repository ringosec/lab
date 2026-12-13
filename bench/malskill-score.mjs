// Score data/bench/malskill-findings.json: a skill is "flagged" when the engine reports >=1 finding.
import { readFileSync, writeFileSync } from 'node:fs';
const r = JSON.parse(readFileSync('data/bench/malskill-findings.json', 'utf8'));
const score = (rows) => {
  const tp = rows.filter((x) => x.label === 'malicious' && x.findings.length).length;
  const fp = rows.filter((x) => x.label === 'benign' && x.findings.length).length;
  const mal = rows.filter((x) => x.label === 'malicious').length;
  return { skills: rows.length, malicious: mal, benign: rows.length - mal, tp, fp, fn: mal - tp,
    precision: tp + fp ? +(tp / (tp + fp)).toFixed(3) : null, recall: mal ? +(tp / mal).toFixed(3) : null };
};
const out = {
  all: score(r), parseable: score(r.filter((x) => x.parsed)),
  withJs: r.filter((x) => x.jsFiles).length, withTsOnly: r.filter((x) => !x.jsFiles && x.tsFiles).length,
  withTs: r.filter((x) => x.tsFiles).length, parseErrors: r.reduce((a, x) => a + x.parseErrors, 0),
  jsFiles: r.reduce((a, x) => a + x.jsFiles, 0), tsFiles: r.reduce((a, x) => a + x.tsFiles, 0),
  findingRules: r.flatMap((x) => x.findings.map((f) => f.rule)),
  flagged: r.filter((x) => x.findings.length).map((x) => [x.label, x.skill, x.findings.length]),
};
writeFileSync('data/bench/malskill-score.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
