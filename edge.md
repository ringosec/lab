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
