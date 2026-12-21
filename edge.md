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

## Drift (started 2026-12-21)
The last candidate edge: a public, registry-wide record of MCP tool definitions changing over time.
Incumbents (Snyk mcp-scan, Cisco) pin tool hashes on the client, per install. Nobody publishes the history.

What runs (`snapshot.mjs`, `.github/workflows/drift.yml`, Mondays 05:41 UTC):
- The same 200 npm servers (seed 42, `data/sample-seed42.json`). Each week the npm `latest` of every one is
  installed in a container (registry access, no credentials, `--ignore-scripts`), then started over stdio in a
  second container with no network, no env, a read-only filesystem, no capabilities, 512 MB.
- `initialize`, then `tools/list` (paginated). Name, description and inputSchema of every tool, plus a sha256
  of the three (canonical JSON), go to `snapshots/<date>/tools.json`.
- `snapshot.mjs --diff` against the previous week writes `snapshots/<date>/drift.json`: per server, the tools
  added, removed and changed (and which field). Committed here, in public.
- `test/drift-planted.mjs` (in `npm test` and in the workflow) plants a changed description, a changed schema,
  a removed tool and an added tool into the newest snapshot and fails unless the diff reports exactly those.
  Proven red against a diff that ignores descriptions.

Baseline, 2026-12-21: **133 of 200 servers answered `tools/list`, 2,151 tools.** The other 67: 58 exit
on start (stderr is not kept, so the cause per server is unknown; a missing API key or config in env, which the sandbox never gives, is the likely one), 5 failed to install, 2 timed out
twice at 60 s, 1 rejected `initialize`, 1 has no bin or main. A rerun of 12 answering servers gave 0 drift events
on the 6 that answered both times; the other 6 timed out on a machine at load 62 and answered alone in 15 s,
hence one retry at 60 s. So coverage week to week is the 133 minus whatever is flaky that day, and drift is
counted only on servers that answered both weeks.

Already seen before the first diff: 59 of 200 servers had an npm `latest` newer than the version the registry
listed when the sample was drawn. Versions move. Whether tool definitions move with them is what the next four
weeks measure.

**Definitions.** A *meaningful drift event* is one server, answering `tools/list` in two consecutive weekly
snapshots, whose tools differ: one added or removed, or a description or inputSchema hash changed. A new
version with identical tools is not an event, and neither is a server that answered one week and not the
next (`unknown` in `drift.json`). One server counts once per week, however many tools changed.

**Kill line: 5 or more meaningful drift events per month across the 200 servers, or drift is not an edge.**
A month is the first four weekly diffs (to 2027-01-18). Below 5, there is too little change for a public
history to be worth more than the client-side hash pinning the incumbents already ship. Reaching 5 is
necessary, not sufficient: the events then have to be read for whether any is something a user would want
to be warned about (a description that now instructs the model, a new write or network tool).
