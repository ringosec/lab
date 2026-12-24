// Every VALUES.md driver we can count today, appended to data/scoreboard.jsonl so each run shows
// the trend against the last one. A driver we cannot count yet prints "not yet" instead of a guess.
// usage: node scoreboard.mjs [--no-write]
import { readFileSync, readdirSync, appendFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { readIfExists } from './npm-url.mjs';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

// 1–3 Trust: strict precision per verified seed.
const precision = {};
for (const f of readdirSync('data').filter((f) => /^verdicts-.+\.json$/.test(f))) {
  const v = json(`data/${f}`);
  precision[f.slice(9, -5)] = { n: v.length, strict: +(v.filter((x) => x.verdict === 'tp').length / v.length).toFixed(3) };
}

// A Velocity: intent opened → shipped, in days (shipped = last commit to its intent.md).
const leadTime = {};
for (const slug of readdirSync('.sdlc/intents')) {
  const p = `.sdlc/intents/${slug}/intent.md`;
  if (!existsSync(p)) continue;
  const md = readFileSync(p, 'utf8');
  const opened = md.match(/Opened:\*\*\s*(\d{4}-\d{2}-\d{2})/)?.[1];
  leadTime[slug] = /Status:\*\*\s*shipped/.test(md) && opened ? days(opened, git('log', '-1', '--format=%cs', '--', p)) : 'open';
}

// C Data: servers scanned in the latest rescan, and how many have a finding.
const scanned = json('data/findings.json');
const data = { servers: scanned.length, withFindings: scanned.filter((s) => s.findings?.length).length };

// Free-tier adoption, open channel: weekly npm downloads of the plugin the verdicts come from.
// ponytail: npm is the only live channel; add the API/CDN counts when the oracle serves.
let npmWeekly = 'unreachable';
try {
  const r = await fetch('https://api.npmjs.org/downloads/point/last-week/eslint-plugin-mcp-sdk-security');
  npmWeekly = (await r.json()).downloads ?? npmWeekly;
} catch {}

const row = {
  date: new Date().toISOString().slice(0, 10),
  precision, leadTimeDays: leadTime, data, npmWeekly,
  revenue: 'not yet', plgSecondsToFirstVerdict: 'not yet', channelsLive: 1, noTelemetryFields: 0,
};

const hist = 'data/scoreboard.jsonl';
const rows = readIfExists(() => readFileSync(hist, 'utf8'));
const last = rows ? JSON.parse(rows.trim().split('\n').at(-1)) : null;
console.log(JSON.stringify(row, null, 2));
if (last) console.log(`\nvs ${last.date}: npm ${last.npmWeekly} → ${row.npmWeekly}, servers ${last.data.servers} → ${row.data.servers}`);
if (!process.argv.includes('--no-write')) appendFileSync(hist, JSON.stringify(row) + '\n');
