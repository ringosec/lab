# Design — tool-argument taint verdicts

Intent: [`intent.md`](./intent.md). **Status:** shipped.

## Requirements
- R1: A finding needs a source → sink path. The source is a parameter of a tool handler registered
  via `server.tool(name, schema, handler)`, `registerTool(name, cfg, handler)`, or the
  `CallToolRequestSchema` handler's `request.params.arguments`. Measured on the seed-42 sample:
  60, 63 and 37 of 200 packages use each.
- R2: Sinks are `fs.*` path arguments (CWE-22), `child_process` exec/spawn command strings (CWE-78),
  `fetch`/`http(s).request`/`axios` URLs (CWE-918), `eval`/`Function` (CWE-95), and
  `vm`/`v8.deserialize` (CWE-502).
- R3: A path is cut by a sanitizer we recognise: a `path.resolve`+`startsWith(root)` check, a regex
  `test` guard, an allowlist `includes`, or a `new URL(x, FIXED_BASE)` whose host is unchanged.
- R4: Skip files that are bundled or vendored. A file is bundled when it has a `//# sourceMappingURL`
  or is in `node_modules`, or when it is a chunk over 200 KB with more than 1 module wrapper. When a
  source map exists (42/200 ship one), map findings back to the original source.
- R5: Each finding outputs `{rule, cwe, file, line, toolName, argName, sink}`.
- R6: The taint lives in `eslint-plugin-mcp-sdk-security`'s existing `*-in-tool` rules, which
  already follow tool arguments within a file; they now also follow them into a handler that a
  sibling module registers (bundled `dist/chunk-*.js`, `./handlers.ts`). Open (VALUES 4), tested
  per rule. (Changed during Build 2026-12-09 from a new `no-tool-arg-to-sink` rule: the existing
  rules missed open-finding-s10 only because its sinks sit in a module with no SDK import.) The
  scanner config runs only the MCP rules. The generic node and secure-coding rules leave the
  oracle.

## Design
1. eslint repo, branch `sdlc/taint-verdicts`: the `*-in-tool` rules seed handler roots from sibling
   and parent-dir modules that import the SDK and register this file's exports.
2. foundation: change `sample.mjs` to take `--seed`, and drop the bundled-file filter into `scan.mjs`.
   Rescan a fresh seed-7 sample with the new config.
3. Hand-verify 20+ findings (a subagent with no stake, untrusted files read-only) into
   `data/verdicts-seed7.json`.
4. `check-precision.mjs` computes strict precision and confirms that open-finding-9 is still found.

## Verification
- In the eslint repo: the rule's own tests, including the open-finding-s10 pattern as an invalid case.
- In foundation: the command below.

**Check:** `node check-precision.mjs data/verdicts-seed7.json --min-strict 0.5 --min-n 20 --must-find open-finding-9`

## Rejected alternatives
- LLM triage of findings: breaks VALUES 3 (deterministic) and moves the cost to every query.
- Tuning the 400+ existing generic rules down: they answer "is this code sloppy", not "can a tool
  caller hurt me". That is a different question.
- CodeQL: precise, but a heavy dependency and slow over 20k packages. Our own AST rule keeps the
  zero-dependency principle.

## Out of scope
Python servers (PyPI), cross-module taint, and remote (HTTP) servers whose code we do not have.

## Result (2026-12-09)
`node check-precision.mjs data/verdicts-seed7.json --min-strict 0.5 --min-n 20 --must-find open-finding-9`
→ PASS: strict precision **0.56** (14 tp / 25, independent read-only reviewer), open-finding-9 found
(13 findings, 3 sampled, all tp). Seed 7: 200 scanned, 0 errors, 19 with findings.

| rule | tp | fp |
|---|---|---|
| no-path-traversal-in-tool | 7 | 6 |
| no-ssrf-in-tool | 3 | 4 |
| require-http-transport-hardening | 3 | 1 |
| no-command-injection-in-tool | 1 | 0 |

The margin is thin (0.56 vs 0.5). Next intent, by FP volume:
1. SSRF fires when a tool arg fills only the path/query of a fixed host (4/4 ssrf fp). Taint the host, not the URL.
2. A central guard wrapping every `registerTool` (allowed-dirs check) is not seen as a sanitizer.

Eslint PR: https://github.com/ofri-peretz/eslint/pull/2065 (the human merge is the Deploy gate).
