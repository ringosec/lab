// Diff tool definitions between two history snapshots.
// Usage: node drift.mjs older.json newer.json   |   node drift.mjs --history data/history newer.json
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';

export const DAY = /^\d{4}-\d\d-\d\d\.json(\.gz)?$/;
export const load = (f) => JSON.parse((f.endsWith('.gz') ? gunzipSync(readFileSync(f)) : readFileSync(f)).toString('utf8'));
const cmpVer = (a, b) => {
  const pa = a.split(/[.+-]/), pb = b.split(/[.+-]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? '', y = pb[i] ?? '';
    const d = /^\d+$/.test(x) && /^\d+$/.test(y) ? x - y : x.localeCompare(y);
    if (d) return d;
  }
  return 0;
};
// pkg -> newest record across the given snapshots
const newest = (snaps) => {
  const m = new Map();
  for (const s of snaps) for (const v of Object.values(s.versions ?? {})) {
    const cur = m.get(v.pkg);
    if (!cur || cmpVer(v.version, cur.version) > 0) m.set(v.pkg, v);
  }
  return m;
};
const key = (x) => JSON.stringify(x ?? null);

export function drift(olderSnaps, newer) {
  const before = newest(olderSnaps), after = newest([newer]), out = [];
  for (const [pkg, b] of after) {
    const a = before.get(pkg);
    if (!a || a.version === b.version || a.extract !== 'ok' || b.extract !== 'ok') continue;
    const at = new Map(a.tools.map((t) => [t.name, t])), bt = new Map(b.tools.map((t) => [t.name, t]));
    const line = (kind, tool) => out.push(`${kind} ${pkg} ${tool} ${a.version} -> ${b.version}`);
    for (const [n, t] of bt) {
      const o = at.get(n);
      if (!o) line('tool-added', n);
      else {
        if (o.description !== t.description) line('description-changed', n);
        if (key(o.inputSchema) !== key(t.inputSchema)) line('schema-changed', n);
      }
    }
    for (const n of at.keys()) if (!bt.has(n)) line('tool-removed', n);
  }
  return out.sort();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  let older, newerFile;
  try {
    if (args[0] === '--history') {
      newerFile = args[2];
      const name = newerFile.split('/').pop();
      older = readdirSync(args[1]).filter((f) => DAY.test(f) && f.slice(0, 10) < name.slice(0, 10))
        .map((f) => load(join(args[1], f)));
    } else {
      older = [load(args[0])];
      newerFile = args[1];
    }
    var newer = load(newerFile);
  } catch (e) {
    console.error(`drift: ${e.message}\nusage: node drift.mjs older.json newer.json | --history <dir> newer.json`);
    process.exit(2);
  }
  const lines = drift(older, newer);
  for (const l of lines) console.log(l);
  console.log(`${lines.length} change(s)`);
}
