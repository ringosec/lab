# Spec: family-dogfood

## Design
The CLI is one burgee `defineCommand` per verb (`scan` first). It wraps the lab's ESLint call with the
published family plugins (`mcp-sdk-security`, `node-security`, `secure-coding`) and a TS parser, and
reads a local repo path instead of tarballs.
Rejected: a standalone script with `process.argv`, which would bypass burgee's JSON, schema and MCP
outputs (Interlace rule 5).

## Steps
Each step names the command that proves it is done. Each of those commands fails on today's code.

1. **List third parties.**
   - Files: `third-parties.md` (one table: package, repo, reason or Interlace replacement) and
     `scripts/third-parties.mjs`, which reads each ringosec repo's `package.json` direct deps and exits
     1 on a dep that is not listed.
   - Proof: `node scripts/third-parties.mjs` exits 0. Today the file is missing.
2. **CLI skeleton on burgee.**
   - Files: `cli/package.json` (deps: `burgee` plus the family plugins; no others outside step 1's
     list) and `cli/index.mjs`.
   - Proof: `node cli/index.mjs scan --help` and `node cli/index.mjs --schema` exit 0.
3. **Scan a local repo, TS included.**
   - Files: `cli/scan.mjs`, a port of the `scan.mjs` loop. It uses `git ls-files` for the file set and
     keeps the "linted 0 files is broken, not clean" guard.
   - Proof: `node cli/index.mjs scan ~/repos/ofriperetz.dev/burgee --json | node -e "…files>0 && ts>0"`.
     Today it has no TS files.
4. **Dogfood run and scoreboard.**
   - Files: `cli/dogfood.mjs`. It scans the three repos and appends a counts-only line to
     `data/dogfood.jsonl`. Per-finding output goes to `data/private/` (gitignored), and the
     real-or-false-alarm triage is done there.
   - Proof: `node cli/dogfood.mjs` writes 3 lines and prints precision from the triage file.
5. **Canary per repo.**
   - Files: `test/fixtures/canary/` (one known-positive file per plugin), injected into the scanned file
     set at run time and never committed to the target repos.
   - Proof: `node cli/dogfood.mjs --canary-only` exits 1 if any canary is missed. Deleting a rule from
     the config makes it fail.
6. **Site back on the registry.**
   - Fix `TOPBAR_ROW_ITEM` in Interlace's topbar: move it to a module without `"use client"`, and add
     a test that renders the server topbar and checks the class.
   - Then re-pull the components in `ringosec/ringosec` and drop the local patch.
   - Proof: a registry diff of `components/ui` is empty.

## Checks
- `npm test` in lab runs `scripts/third-parties.mjs` and `cli/dogfood.mjs --canary-only`.
- Both are red today: one file is missing, the other command does not exist.
- The scoreboard's control band is checked by `scoreboard.mjs`, extended to read `dogfood.jsonl`.

## Open decisions (default taken unless Ofri says otherwise)
- **CLI home:** `cli/` in `ringosec/lab` (default), or a new `ringosec/cli` repo. Creating the
  GitHub repo is Ofri's call.
- **CLI licence:** FSL-1.1-ALv2, like lab (default).
- **TS parser:** keep `typescript-eslint`, listed in step 1 (default). An oxc-based parser built in
  Interlace would be a later intent.
- **Findings on our own MIT repos:** fixed as PRs in those repos (default; they are ours). Repo-level
  counts go in public; findings are never named in lab while open.
