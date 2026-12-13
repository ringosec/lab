# Design: fewer false alarms in tool-argument verdicts

Intent: [`intent.md`](./intent.md). **Status:** built, Check passing (2026-12-13); ships on merge.

## Requirements
- R1 (SSRF, fixed host): `no-ssrf-in-tool` reports only when a tool argument can change the
  scheme, host or port. A URL built as a template or concatenation whose leading part is a
  constant or env-derived string that ends at a `/` (`${BASE}/x/${id}`, `BASE + path` where `path`
  starts with a literal `/`) is safe. So is `new URL(arg, FIXED_BASE)` when `arg` starts with a
  literal `/`. A host read from a non-tool source (`process.env`, a module constant) is trusted.
- R2 (central guard): a handler is sanitized when the `registerTool`/`server.tool` call passes
  it through a wrapper function `w(handler)`, and `w` calls a path-check helper on the args
  (`path.resolve` + `startsWith`, or a `realpath` + allowlist compare) before it invokes the
  handler. The lookup is one level deep, in the same module or one it imports.
- R3 (regex-validated name): `if (!/^[\w-]+$/.test(x)) throw|return` or `x.match(...)` with an
  anchored character class that excludes `/`, `\` and `.`, dominating the sink, cuts the path.
  This extends the existing regex-guard sanitizer, which today misses the throw/return form.
- R4 (loopback + auth): `require-http-transport-hardening` treats a `listen(port, host)` whose
  host defaults to `127.0.0.1`/`localhost`, together with a bearer or token check on the request,
  as hardened.
- R5: each newly recognised sanitizer has a valid test case taken from the real FP shape, and
  each has an invalid neighbour (the same shape with the guard broken) so recall is held.

## Design
1. eslint repo, branch `sdlc/fewer-false-alarms`: R1–R4 in the three rules and the shared
   sanitizer helper. Rule tests carry the R5 pairs.
2. foundation: `check-precision.mjs` gains `--keep <verdicts.json>`, which fails if any `tp` from
   that file is missing from the current findings, and `--drop <verdicts.json> --min-dropped N`,
   which counts how many of its `fp` findings are gone.
3. Rescan seed 7 with the new plugin, then sample and scan a fresh seed 11.
4. An independent reviewer (no stake, untrusted files read-only) verifies 20+ seed-11 findings
   into `data/verdicts-seed11.json`.

## Verification
**Check:** `node check-precision.mjs data/verdicts-seed11.json --findings data/findings-seed11.json --min-strict 0.7 --min-n 20 --keep data/verdicts-seed7.json --drop data/verdicts-seed7.json --min-dropped 8`

(`--keep` and `--drop` read seed-7 findings from `data/findings.json`, the seed-7 rescan.)

## Rejected alternatives
- Suppress findings in minified files: screencast-mcp's real guard lives in the same bundle, and
  open-finding-s10's TP is in a dist file. Skipping minified code would lose true positives.
- Lower the severity of SSRF on path-only args instead of dropping it: the finding would still
  be wrong, only quieter. A verdict should be right or absent.
- Per-package allowlists: not deterministic across versions, and nothing a reader can audit.

## Out of scope
Python servers, guards more than one call deep, and checking whether an env-configured base URL
is itself safe.

## Build notes (2026-12-13)

- **R3 needs no code; the seed-7 verdict was wrong.** open-finding-s8 `tools.js:2654` is the `replay`
  branch, guarded only by `if (!name) throw`; the `/^[\w-]+$/` check is in the `record` branch above
  it. `name = "../../x"` reaches `readFile(join(FIXTURES_DIR, ...))`, so the finding is real. The rule
  already treats an anchored regex `.test` as a check (existing test, `no-path-traversal-in-tool.test.ts`).
  The verdict file is left as the reviewer wrote it; the drop check counts it as kept.
- **Measured on seed 7 with the built plugin:** 14/14 true positives kept, 9/11 false positives
  dropped (open-finding-s3 x2, darkradar, domshell, screencast x5). Kept: census-geocode (skipped as ambiguous
  in R1) and open-finding-s8:2654 (above).
- **Screencast needed three more shapes** (eslint commit 28e0c88): an aliased `relative` import, a
  guard inside `try` whose `catch` returns an error, and a wrap applied in a setup function that
  takes the server, with tools registered by other setup functions called after it on the same
  binding. Without them fpDropped was 4.

## Test (2026-12-13)

Check → **PASS**, exit 0. Seed 11, rescanned with the built plugin, labelled by an independent
read-only reviewer: strict precision **0.806** (25 tp / 31).

| rule | tp | fp |
| --- | --- | --- |
| no-path-traversal-in-tool | 24 | 0 |
| no-ssrf-in-tool | 0 | 3 |
| require-http-transport-hardening | 1 | 3 |

Seed 7 against the new baseline: 14/14 tp kept, 9 fp dropped. `data/findings.json` is now the
seed-7 scan with this build. The remaining false positives on seed 11 are three fixed-host SSRF
helpers reached through a `path.startsWith("http")` branch (the census shape) and three transport
findings behind route-level auth or an Origin check in another file. Those are the next intent's
targets. Ships when the eslint PR on `sdlc/fewer-false-alarms` merges.
