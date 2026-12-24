// Runtime tool snapshots and their drift (edge.md items 2b and 2e).
//   node snapshot.mjs [--sample data/sample-seed42.json] [--out snapshots] [--only pkg] [--jobs 2]
//     installs each server's npm `latest` in a container (registry access, no credentials, no install
//     scripts), then starts it over stdio in a second container with no network, no env and a
//     read-only filesystem, and records tools/list -> snapshots/<date>/tools.json
//   node snapshot.mjs --diff older/tools.json newer/tools.json   -> drift JSON on stdout
// Logs counts only: the cron log is public, and a server's stderr is not ours to publish.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const IMAGE = 'node:24-bookworm-slim';
// ponytail: one retry on timeout; startup under load (a busy machine, 4 jobs on a runner) can exceed 60s once.
const TIMEOUT_MS = 60_000;

const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`
  : JSON.stringify(v ?? null);
export const toolHash = (t) => createHash('sha256').update(canon({ name: t.name, description: t.description ?? null, inputSchema: t.inputSchema ?? null })).digest('hex');

// One event per server whose tool set changed; `lines` counts the tool-level changes inside them.
export function diff(older, newer) {
  const servers = {};
  let unknown = 0;
  for (const [pkg, b] of Object.entries(newer.servers)) {
    const a = older.servers[pkg];
    if (a?.status !== 'ok' || b.status !== 'ok') { unknown++; continue; }
    const at = new Map(a.tools.map((t) => [t.name, t])), bt = new Map(b.tools.map((t) => [t.name, t]));
    const added = [...bt.keys()].filter((n) => !at.has(n)).sort();
    const removed = [...at.keys()].filter((n) => !bt.has(n)).sort();
    const changed = [...bt.keys()].filter((n) => at.has(n) && at.get(n).sha256 !== bt.get(n).sha256).sort().map((name) => ({
      name, fields: ['description', 'inputSchema'].filter((f) => canon(at.get(name)[f]) !== canon(bt.get(name)[f])),
    }));
    if (added.length || removed.length || changed.length)
      servers[pkg] = { from: a.version, to: b.version, added, removed, changed };
  }
  const lines = Object.values(servers).reduce((n, s) => n + s.added.length + s.removed.length + s.changed.length, 0);
  return { from: older.date, to: newer.date, compared: Object.keys(newer.servers).length - unknown, unknown, events: Object.keys(servers).length, lines, servers };
}

const docker = (args, opts = {}) => spawnSync('docker', args, { encoding: 'utf8', timeout: 180_000, ...opts });

function install(pkg, dir) {
  // --userconfig /dev/null and an empty env: no npm token reaches the container.
  const r = docker(['run', '--rm', '--env', 'HOME=/tmp', '-v', `${dir}:/w`, IMAGE, 'npm', 'install', '--prefix', '/w',
    '--ignore-scripts', '--no-audit', '--no-fund', '--userconfig', '/dev/null', `${pkg}@latest`]);
  if (r.status !== 0) return null;
  const pj = JSON.parse(readFileSync(join(dir, 'node_modules', pkg, 'package.json'), 'utf8'));
  const bins = typeof pj.bin === 'string' ? { [pkg.split('/').pop()]: pj.bin } : pj.bin ?? {};
  const base = pkg.split('/').pop();
  const name = bins[base] ? base : Object.keys(bins)[0];
  const entry = name ? `/w/node_modules/${pkg}/${bins[name]}` : pj.main ? `/w/node_modules/${pkg}/${pj.main}` : null;
  return { version: pj.version, entry };
}

function listTools(entry, dir) {
  return new Promise((resolve) => {
    const p = spawn('docker', ['run', '--rm', '-i', '--network', 'none', '--read-only', '--tmpfs', '/tmp',
      '--env', 'HOME=/tmp', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--memory', '512m',
      '--pids-limit', '256', '-v', `${dir}:/w:ro`, '-w', '/tmp', IMAGE, 'node', entry], { stdio: ['pipe', 'pipe', 'ignore'] });
    let buf = '', tools = [], done = false;
    const send = (m) => p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
    const finish = (r) => { if (done) return; done = true; clearTimeout(timer); p.kill('SIGKILL'); resolve(r); };
    const timer = setTimeout(() => finish({ status: 'timeout' }), TIMEOUT_MS);
    p.on('exit', () => finish({ status: 'exit' }));
    p.stdin.on('error', () => {});
    p.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        let m; try { m = JSON.parse(line); } catch { continue; } // servers that log to stdout
        if (m.id === 1) {
          if (m.error) return finish({ status: 'init-error' });
          send({ method: 'notifications/initialized' });
          send({ id: 2, method: 'tools/list', params: {} });
        } else if (m.id >= 2) {
          if (m.error) return finish({ status: 'list-error' });
          tools.push(...(m.result?.tools ?? []));
          if (m.result?.nextCursor && m.id < 50) send({ id: m.id + 1, method: 'tools/list', params: { cursor: m.result.nextCursor } });
          else finish({ status: 'ok', tools });
        }
      }
    });
    send({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'ringosec-snapshot', version: '1' } } });
  });
}

async function snapshotOne({ server, pkg }) {
  const dir = mkdtempSync(join(tmpdir(), 'ringo-snap-'));
  try {
    const inst = install(pkg, dir);
    if (!inst) return { server, status: 'install-failed' };
    if (!inst.entry) return { server, version: inst.version, status: 'no-entry' };
    let r = await listTools(inst.entry, dir);
    if (r.status === 'timeout') r = await listTools(inst.entry, dir);
    const tools = (r.tools ?? []).map((t) => ({ name: t.name, description: t.description ?? null, inputSchema: t.inputSchema ?? null, sha256: toolHash(t) }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { server, version: inst.version, status: r.status, ...(r.status === 'ok' ? { tools } : {}) };
  } finally {
    // root-owned files from the container: remove them from inside one.
    docker(['run', '--rm', '-v', `${dir}:/w`, IMAGE, 'sh', '-c', 'rm -rf /w/* /w/.[!.]*']);
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  if (argv[0] === '--diff') {
    process.stdout.write(`${JSON.stringify(diff(JSON.parse(readFileSync(argv[1], 'utf8')), JSON.parse(readFileSync(argv[2], 'utf8'))), null, 1)}\n`);
  } else {
    const sample = JSON.parse(readFileSync(arg('--sample', 'data/sample-seed42.json'), 'utf8')).filter((s) => !arg('--only') || s.pkg === arg('--only'));
    const date = new Date().toISOString().slice(0, 10), out = join(arg('--out', 'snapshots'), date);
    const servers = {}, queue = [...sample];
    // ponytail: 2 workers, the machine-wide cap on concurrent installs.
    await Promise.all(Array.from({ length: Number(arg('--jobs', 2)) }, async () => {
      for (let s; (s = queue.shift());) {
        servers[s.pkg] = await snapshotOne(s);
        const n = Object.keys(servers).length;
        if (n % 10 === 0) console.log(`${n}/${sample.length}`);
      }
    }));
    const sorted = Object.fromEntries(Object.entries(servers).sort(([a], [b]) => a.localeCompare(b)));
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'tools.json'), `${JSON.stringify({ date, image: IMAGE, servers: sorted }, null, 1)}\n`);
    const by = {};
    for (const s of Object.values(sorted)) by[s.status] = (by[s.status] ?? 0) + 1;
    console.log(JSON.stringify({ out, servers: sample.length, by, tools: Object.values(sorted).reduce((n, s) => n + (s.tools?.length ?? 0), 0) }));
  }
}
