// Deterministic sample of N npm-packaged servers (seeded shuffle) -> data/sample.json
import { readFileSync, writeFileSync } from 'node:fs';
const N = Number(process.argv[2] ?? 200);
const all = JSON.parse(readFileSync('data/registry.json', 'utf8'));
const npm = all.filter((s) => s._meta?.['io.modelcontextprotocol.registry/official']?.isLatest)
  .flatMap((s) => (s.server.packages ?? []).filter((p) => p.registryType === 'npm').slice(0, 1)
    .map((p) => ({ server: s.server.name, pkg: p.identifier, version: p.version })));
const uniq = [...new Map(npm.map((x) => [x.pkg, x])).values()];
let seed = 42; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
for (let i = uniq.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [uniq[i], uniq[j]] = [uniq[j], uniq[i]]; }
writeFileSync('data/sample.json', JSON.stringify(uniq.slice(0, N), null, 1));
console.log({ uniquePkgs: uniq.length, sampled: Math.min(N, uniq.length) });
