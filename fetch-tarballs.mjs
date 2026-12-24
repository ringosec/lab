// Untrusted: tarballs are extracted under ../ringo-untrusted and only parsed, never run.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { folderName, registryUrl, tarballUrl } from './npm-url.mjs';
const OUT = new URL('../ringo-untrusted/', import.meta.url).pathname;
const sample = JSON.parse(readFileSync('data/sample.json', 'utf8'));
const res = [];
const one = async (s) => {
  try {
    const meta = await (await fetch(registryUrl(s.pkg, s.version))).json();
    if (!meta.dist?.tarball) return res.push({ ...s, ok: false, why: 'no-version' });
    const buf = Buffer.from(await (await fetch(tarballUrl(meta.dist.tarball))).arrayBuffer());
    const dir = OUT + folderName(s.pkg); mkdirSync(dir, { recursive: true });
    writeFileSync(dir + '.tgz', buf);
    execFileSync('tar', ['-xzf', dir + '.tgz', '-C', dir, '--no-same-owner']);
    res.push({ ...s, ok: true, dir, deps: Object.keys(meta.dependencies ?? {}) });
  } catch (e) { res.push({ ...s, ok: false, why: String(e.message).slice(0, 80) }); }
};
for (let i = 0; i < sample.length; i += 8) await Promise.all(sample.slice(i, i + 8).map(one));
writeFileSync('data/fetched.json', JSON.stringify(res, null, 1));
console.log({ ok: res.filter((r) => r.ok).length, failed: res.filter((r) => !r.ok).length });
