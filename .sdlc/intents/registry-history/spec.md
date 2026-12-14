# Design — registry-wide MCP history, parse-only, daily

Intent: [`intent.md`](./intent.md). **Status:** accepted by Ofri 2026-12-13.

## Design
- **Shape:** one script `history.mjs` (list → fetch → parse → write), one `drift.mjs`, one workflow
  `.github/workflows/history.yml` (`cron: '17 4 * * *'` plus `workflow_dispatch`). Node stdlib plus
  `espree`, already installed through `eslint`. No new dependency, no server, $0.
- **Rejected:** running each server to call `tools/list` (`drift-history` layer B): executes untrusted
  code and needs a sandbox; static parse gets the same three fields for the common SDK call shapes.

### What is listed
1. MCP Registry: `GET /v0/servers?updated_since=<last run>` by cursor, so a day costs only the new
   publishes, not the 340 MB full list. First run walks everything.
2. npm: `/-/v1/search?text=keywords:mcp` by `from`, 250 a page, newest first, stopping at the first
   page whose packages are all already known at their `latest`.
3. Union by `pkg@version`. Skip any server version already in `data/history/` (append-only; a
   version is recorded once, the day it is first seen).

### How a tarball is read (untrusted, parse-only)
- Fetch `dist.tarball`; refuse over 20 MB. `sha256` the bytes as fetched and compare to npm's
  `dist.integrity`; a mismatch is recorded, not trusted.
- `zlib.gunzipSync` in memory and walk the ustar headers in memory (about 30 lines of stdlib).
  **Nothing is written to disk**, so no path traversal or symlink can reach the runner.
- Parse `.js/.mjs/.cjs` files under 2 MB with `espree` (`ecmaVersion: 'latest'`, module then script).
  Never `require`, `import` or `eval`.
- Tool definitions found statically:
  - `x.tool('name', 'description', {...}, fn)` and its 2- and 3-argument forms (TS SDK `McpServer.tool`);
  - `x.registerTool('name', { description, inputSchema }, fn)`;
  - object literals with `name` and `inputSchema` (or `description` + `input_schema`) inside an array
    or a `tools/list` handler's return.
  - Strings: literals and no-expression template literals; anything else records `null`.
  - `inputSchema`: a pure JSON literal is stored as JSON (`schemaForm: "json"`); anything else
    (zod, a variable) stores the source text slice (`schemaForm: "source"`).
- Budget: at most 3,000 tarballs a run (8 in parallel), newest publishes first, so the 100,785-version
  backfill finishes in about five weeks while each day's new versions always fit.

### Snapshot file `data/history/YYYY-MM-DD.json.gz`

Gzipped, minified JSON: the first live day was 70 MB raw (68k tools from 3,000 versions), 13.8 MB gzipped; GitHub refuses files over 100 MB. `drift.mjs` reads `.json` and `.json.gz`.
```json
{ "date": "2026-12-14", "listed": { "registry": 0, "npm": 0 }, "budgetLeft": 0,
  "versions": { "<pkg>@<version>": {
    "pkg": "", "version": "", "publishedAt": "", "from": ["registry", "npm"],
    "tarballSha256": "", "integrityOk": true,
    "extract": "ok | no-tools | no-js | parse-error | too-large | fetch-error",
    "tools": [ { "name": "", "description": "", "inputSchema": {}, "schemaForm": "json", "file": "dist/index.js" } ] } } }
```
Keys sorted, so a re-run of the same day is byte-identical.

### `drift.mjs older.json newer.json`
For each package in `newer`, compare its newest version there with its newest version in `older`
(or, with `--history data/history`, with the newest earlier record of that package anywhere in the
history). Print one line per change, `<kind> <pkg> <tool> <fromVersion> -> <toVersion>`, kinds
`tool-added`, `tool-removed`, `description-changed`, `schema-changed`; then a count. Exit 0;
exit 2 only on unreadable input.

## Steps
1. `test/fixtures/history/2026-01-01.json` and `2026-01-02.json`: `@acme/mcp` 1.0.0 → 1.1.0, where
   `read_file`'s description changes, `delete_file` is added, `list` is unchanged. Then `drift.mjs`.
   Proof: the Check below (red today: `drift.mjs` does not exist).
2. `history.mjs` tarball reader and extractor, against `test/fixtures/tarballs/acme-mcp-1.0.0.tgz`,
   a hand-built tarball whose `index.js` uses all three call shapes.
   Proof: `node history.mjs --parse test/fixtures/tarballs/acme-mcp-1.0.0.tgz` prints 3 tools, each
   with name and description (red today: no script).
3. `history.mjs` listing and budget, run locally with `--limit 50 --date 2026-12-14`.
   Proof: `data/history/2026-12-14.json` has 50 versions, and running it again changes no byte.
4. `.github/workflows/history.yml`: `contents: write`, Node 22, `npm ci`, `node history.mjs`,
   commit `data/history/` as `ringosec-history[bot]` only if changed. Proof: one `workflow_dispatch`
   run commits a file (`gh run list -w history.yml` shows success).
5. Add `"test": "<the Check>"` to `package.json`, replacing the failing placeholder.

## Checks
**Check:** `node drift.mjs test/fixtures/history/2026-01-01.json test/fixtures/history/2026-01-02.json | grep -q '^description-changed @acme/mcp read_file 1.0.0 -> 1.1.0$'`
Red on today's code (no `drift.mjs`). It also catches a drift that stops seeing description edits,
the change we most need to record.

## Open decisions (default taken unless Ofri says otherwise)
- **Where the history lives:** `ringosec/foundation` `data/history/`, as asked. Default: here; move to
  a public `ringosec/drift` repo when we publish, carrying git history with `git filter-repo`. If
  foundation is private, Actions minutes count (about 10 min a day, within the free 2,000/month).
- **`drift-history`:** this replaces its layer B (Docker `tools/list`). Default: mark it superseded
  on acceptance; its layer A (registry publish log) is covered here by recording `publishedAt` and
  `from` per version.
- **npm search reach:** npm search may stop paging before 107,948. Default: record `listed.npm` each
  day and accept the gap; registry plus the newest npm publishes are what history needs going forward.
- **Packages with no tools found:** recorded with `extract: "no-tools"` and the sha256 anyway, so a
  later better extractor can re-read the same bytes and prove it is the same tarball.
- **foundation is 30 commits ahead of origin, unpushed.** The cron runs only once main is pushed.
  Default: push on acceptance, with the build.
