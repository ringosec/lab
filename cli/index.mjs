#!/usr/bin/env node
// ringosec: one burgee declaration -> help, --json, --schema, --mcp.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { defineCommand, defineProgram, run } from 'burgee';
import { listFiles, scan } from './scan.mjs';

const LAB = new URL('..', import.meta.url).pathname;
const FAMILY = ['interlace', 'burgee', 'eslint'].map((r) => join(homedir(), 'repos/ofriperetz.dev', r));
const CANARY = join(LAB, 'canary'); // not under test/: the plugins skip test paths by design

const scanCmd = defineCommand({
  name: 'scan',
  description: 'Lint a local git repo (JS and TS) with the family security plugins',
  arguments: [{ name: 'path', required: true }],
  effects: 'read_only',
  run: async ({ positionals }) => {
    const dir = resolve(positionals[0]);
    const { files, skipped } = listFiles(dir);
    const r = await scan(dir, files);
    return { repo: basename(dir), files: files.length, skipped, ...r };
  },
});

// Each canary file names the rule it must trigger: canary/<plugin>__<rule>.<ext>.
async function canaries() {
  const files = readdirSync(CANARY);
  const r = await scan(CANARY, files);
  const missed = files.filter((f) => {
    const rule = f.replace(/\.[^.]+$/, '').replace('__', '/');
    return !r.findings.some((x) => x.file === f && x.rule === rule);
  });
  return { canaries: files.length, missed };
}

const dogfood = defineCommand({
  name: 'dogfood',
  description: 'Scan the Interlace family repos, append counts to data/dogfood.jsonl, keep findings private',
  options: { canaryOnly: { type: 'boolean', description: 'only check that every seeded canary is found' } },
  effects: 'non_idempotent', // appends a scoreboard line each run
  run: async ({ options }) => {
    const c = await canaries();
    if (c.missed.length) throw new Error(`canary missed: ${c.missed.join(", ")}`);
    if (options.canaryOnly) return { ...c, ok: true };
    const priv = join(LAB, 'data/private');
    mkdirSync(priv, { recursive: true });
    const triage = existsSync(join(priv, 'triage.json')) ? JSON.parse(readFileSync(join(priv, 'triage.json'), 'utf8')) : {};
    const lines = [];
    for (const dir of FAMILY) {
      const { files, skipped } = listFiles(dir);
      const r = await scan(dir, files);
      const repo = basename(dir);
      writeFileSync(join(priv, `${repo}.json`), JSON.stringify(r.findings, null, 2));
      // triage.json: { "<repo>:<file>:<line>:<rule>": "real" | "false-alarm" }
      const judged = r.findings.map((f) => triage[`${repo}:${f.file}:${f.line}:${f.rule}`]).filter(Boolean);
      const real = judged.filter((v) => v === 'real').length;
      const line = { date: new Date().toISOString().slice(0, 10), repo, files: files.length, ts: r.ts, skipped,
        findings: r.findings.length, byRule: r.byRule, parseErrors: r.parseErrors, crashes: r.crashes.length, ms: r.ms,
        judged: judged.length, precision: judged.length ? +(real / judged.length).toFixed(3) : null };
      appendFileSync(join(LAB, 'data/dogfood.jsonl'), JSON.stringify(line) + '\n');
      lines.push(line);
    }
    return { ...c, ok: true, repos: lines };
  },
});

run(defineProgram({ name: 'ringosec', description: 'Keep the code you didn’t write safe and current', commands: [scanCmd, dogfood] }));
