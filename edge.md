# Ringo edge spike: interim results (2026-12-09)

## Sample
- MCP Registry: 86,647 servers, 21,817 on npm. Sample: 200 npm servers (seed 42, `sample.mjs`).
- Scan: eslint-plugin-{mcp-sdk-security,node-security,secure-coding} recommended, over 3,120 files.
- Raw result: 812 findings in 85/200 servers. The two regex rules alone account for 432 (53%).

## Precision (hand-verified, 22 findings from 8 high-signal rules, stratified by rule)
| verdict | n |
|---|---|
| TP-exploitable | 1 (open-finding-9: tool arg goes straight to fs.readFile, arbitrary local file read) |
| TP-weak | 9 |
| FP | 12 |

Loose precision is 45%; strict precision is 4.5%.

FP causes, by frequency:
1. Bundled or minified dist with vendored zod/ajv codegen (`new Function`).
2. Credential rules matching non-secrets (base64 descriptors, hint strings).
3. SSRF/file rules not tracking that paths are constants, regex-confined, or have a fixed base URL.

## Read
As shipped, the ofri-peretz/eslint rules are **not** an edge on third-party MCP packages. A trust oracle that is
55% wrong is worse than the opaque scores we wanted to beat. What would make it an edge:
- Scan source, not dist. Skip vendored and bundled chunks (sourcemap or `node_modules`-in-bundle detection).
- Taint from the MCP tool input schema (tool args, then the sink). That is the only path that produced the real TP.
- Measure again. Target strict precision of 50% or more on 20 or more before claiming anything.

The rule fixes above are improvements to ofri-peretz/eslint (a separate project) regardless (a fidelity win). They are not a reason for a hosted company.

## Still open
- 2b: tools/list snapshots plus sha256 drift baseline.
- 2d: incumbents (Snyk agent-scan, Cisco mcp-scanner, Socket) on the same 200.
- 2e: four weekly drift runs.

## Verdict so far
No-go on "verdicts others can't produce" until taint-from-tool-args lands and re-measures.
Drift history (2e) is the remaining candidate edge.

## Re-measure: taint from tool args, source first (2026-12-21)
Same sample (200 npm servers, seed 42). What changed in the scan:
- Rules: only the four taint rules that follow a tool-handler argument to a sink (`no-path-traversal-in-tool`,
  `no-command-injection-in-tool`, `no-ssrf-in-tool`, `no-code-injection-in-tool`), eslint-plugin-mcp-sdk-security 2.4.1.
- Files (`scan.mjs`): shipped `.ts` first, then own sources recovered from sourcemaps (read only inside the package),
  then 1:1 compiled JS. Vendored map sources, `node_modules` regions inside chunks and multi-wrapper bundles are skipped.
  3,433 units linted, against 2,294 under the old selection. `test/scan-units.mjs` checks the selection.
- Raw result: 21 findings in 8 servers (path traversal 18, SSRF 3). One server accounts for 13. The canary is still found.

Hand-verified, all 21 findings, by an independent reviewer that read but never ran the packages:
| verdict | path traversal | SSRF | total |
|---|---|---|---|
| TP-exploitable | 0 | 0 | 0 |
| TP-weak | 15 | 0 | 15 |
| FP | 3 | 3 | 6 |

By server: 0 of 8 have an exploitable finding; 3 have only weak findings, 2 have weak and FP findings, 3 have only FPs.

**Strict precision: 0/21 = 0%** (`check-precision.mjs --min-strict 0.5 --min-n 20 --must-find open-finding-9`
fails). Loose precision is 71% (15/21), up from 45%, so the noise is gone but the hits are not exploits.
The reviewer's bar was stricter than the 2026-12-09 one: it called the canary's arbitrary-path read (line 246,
copied into the output bundle) weak because nothing returns the bytes to the caller. On the old bar that one
counts, for 1/21 = 4.8%. Either way, the result is not near 50%. Earlier seeds measured 56% (seed 7) and 81%
(seed 11) on mixed rules with a looser bar; seed 42 does not repeat them.

Why the hits are weak, not exploitable: they are local stdio tools whose declared purpose is to take a path
(write a PNG, read an image). The caller already chooses the path, and the content is not attacker-shaped.
The FPs are: a fixed base URL with only the path tainted (all 3 SSRF), parameters named like tool args that
never reach a handler, and fixed-suffix temp files derived from a tainted path.

Rule fixes these point to (for ofri-peretz/eslint): treat SSRF as tainted only when the host or scheme is,
require the taint chain to reach the registered handler's args, downgrade `tainted + ".fixed-suffix"`,
and treat an opt-in allowlist call as a guard.

**Go/no-go: No-go.** Strict precision is 0% (4.8% on the old bar) against the 50% target on n=21. Taint from
tool args removes the noise but finds nothing exploitable in this sample, so "verdicts others can't produce"
is not an edge. Drift history (2e) is still the remaining candidate.
