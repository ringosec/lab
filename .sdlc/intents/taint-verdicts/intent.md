# Intent — tool-argument taint verdicts

**Status:** approved · **Opened:** 2026-12-09 · **Owner:** `@ofri-peretz`

## What is wanted
ringosec reports a finding on an MCP server only when a tool argument (from the server's declared
input schema) flows to a dangerous sink: fs, child_process, fetch/http, eval, deserialisation.
Each finding carries the rule, file:line, the argument name, the sink and the CWE.

## Why now
The 2026-12-09 spike ran our three security plugins (recommended configs) over 200 npm MCP servers,
3,120 files. 812 findings came out. On 22 hand-verified findings, strict precision was 4.5%:
1 exploitable, 9 weak, 12 false positives ([edge.md](../../../edge.md)). The one real finding
(open-finding-9, an arbitrary file read) was exactly a tool argument reaching `fs.readFile`.
The false positives were bundled or vendored code, constants, and pattern-matched "secrets".

## Affected users and systems
- `eslint-plugin-mcp-sdk-security`: taint source is the tool args. Ships upstream in the open
  plugin (VALUES 4).
- The ringosec scanner, which skips bundled and vendored chunks.
- `edge.md`, which gets the re-measured precision.

## Constraints
VALUES 1–3: deterministic, every finding explained, no LLM in the verdict path. No regression in
existing plugin tests. Scanning never executes untrusted code.

## Success criteria
- Strict precision of 50% or more on at least 20 hand-verified findings from a fresh seeded sample
  (seed ≠ 42) of 200 npm MCP servers.
- Recall check: the open-finding-9 file read is still found.
- The sample, the verdict sheet and the command that reproduces the number are committed.

## Open questions
- How many servers declare tools with the high-level `server.tool()` / `registerTool()` API versus
  a raw `setRequestHandler(CallToolRequestSchema)`? That decides the taint entry points.
- Source maps are often missing from dist. Do we taint through bundled dist, or scan only the
  tool handlers' own module?
