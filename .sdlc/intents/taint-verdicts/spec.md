# Design — tool-argument taint verdicts

Intent: [`intent.md`](./intent.md). **Status:** approved.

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
- R6: The intra-file taint lives in `eslint-plugin-mcp-sdk-security` as a new rule,
  `no-tool-arg-to-sink`, with valid and invalid tests per sink, so it is open (VALUES 4). The
  scanner config runs only this rule plus the existing MCP rules. The generic node and
  secure-coding rules leave the oracle.

## Design
1. eslint repo: add the rule on branch `sdlc/taint-verdicts`. It tracks local aliases, destructuring
   (`({ path }) =>`) and template-literal concatenation. It is intra-procedural, with one hop into
   same-file functions. `ponytail:` no cross-module flow; add that once the precision data says recall is the problem.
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
