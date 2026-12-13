// Canary: the oracle must still report on a known-positive file, else a zero score means a dead instrument.
import { ESLint } from 'eslint';
const ROOT = new URL('../../ringo-untrusted/', import.meta.url).pathname;
const e = new ESLint({ cwd: ROOT, overrideConfigFile: new URL('../eslint.config.mjs', import.meta.url).pathname });
const f = ROOT + process.argv[2];
const m = (await e.lintFiles([f]))[0].messages.filter((x) => x.ruleId);
console.log(m.length, m.map((x) => x.ruleId + ':' + x.line).join(' '));
if (!m.length) process.exit(1);
