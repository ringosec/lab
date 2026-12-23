// Fails if a skill our endpoint protection classified as malware can be sampled (and so checked out) again.
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const NAME = 'moltbookagent';
const dir = mkdtempSync(join(tmpdir(), 'malskill-'));
try {
  mkdirSync(join(dir, 'data/bench'), { recursive: true });
  writeFileSync(join(dir, 'mal'), `${NAME}\nother\n`);
  writeFileSync(join(dir, 'ben'), 'a\nb\n');
  writeFileSync(join(dir, 'inv'), `WILD_LABEL B1 x  ${NAME}  <- src\nWILD_LABEL B1 x  other  <- src\n`);
  execFileSync(process.execPath, [new URL('./malskill-sample.mjs', import.meta.url).pathname, 'mal', 'ben', 'inv'], { cwd: dir });
  const fresh = JSON.parse(readFileSync(join(dir, 'data/bench/malskill-sample.json'), 'utf8'));
  assert.deepEqual(fresh.malicious, ['other']);
  assert.deepEqual(fresh.blocked, [NAME]);
} finally { rmSync(dir, { recursive: true, force: true }); }
const committed = JSON.parse(readFileSync(new URL('../data/bench/malskill-sample.json', import.meta.url), 'utf8'));
assert(!committed.malicious.includes(NAME), `${NAME} is back in data/bench/malskill-sample.json`);
console.log('malskill blocked ok');
