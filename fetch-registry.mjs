// ponytail: whole registry into one file; paginate by cursor, no deps.
import { writeFileSync } from 'node:fs';
const all = [];
let cursor = '';
do {
  const r = await fetch(`https://registry.modelcontextprotocol.io/v0/servers?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
  if (!r.ok) throw new Error(`registry ${r.status}`);
  const j = await r.json();
  all.push(...j.servers);
  cursor = j.metadata?.nextCursor ?? '';
} while (cursor);
writeFileSync('data/registry.json', JSON.stringify(all));
const latest = all.filter((s) => s._meta?.['io.modelcontextprotocol.registry/official']?.isLatest);
const npm = latest.filter((s) => s.server.packages?.some((p) => p.registryType === 'npm'));
console.log({ versions: all.length, servers: latest.length, npm: npm.length,
  remoteOnly: latest.filter((s) => !s.server.packages?.length).length });
