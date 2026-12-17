# Design — the scanner as a GitHub Action

Intent: [`intent.md`](./intent.md). **Status:** accepted by Ofri 2026-12-16.

---

## Requirements

- **R1** `uses: ringosec/scan@v1` with no inputs scans the checked-out repo's JS and TS files with the
  same config as `lab/cli/scan.mjs`.
- **R2** Each finding becomes one `::warning file=…,line=…,title=<rule>::<message>` workflow command,
  so it appears as an annotation. No API call is made to produce it.
- **R3** The Action writes `ringosec.sarif` and sets output `sarif`. Uploading it to code scanning is
  the user's choice, one extra step (`github/codeql-action/upload-sarif`) shown in the README.
- **R4** Input `fail-on` (`none` default, or `finding`) makes the step exit 1 when findings exist.
- **R5** No network: the engine is a committed `dist/index.mjs` bundle; nothing is fetched at run time.
- **R6** Same commit, same output: findings are sorted by file, line, rule.
- **R7** The fixture repo `test/fixture` (one true positive, one false-positive trap) yields exactly
  one annotation.

## Design

New public repo `ringosec/scan`, FSL-1.1-ALv2:

```
action.yml        runs: using node20, main dist/index.mjs
src/index.mjs     listFiles + scan from lab (copied, not a dependency), then R2/R3/R4
dist/index.mjs    esbuild bundle of src, committed (Actions run committed code)
test/fixture/     two files: a real finding and a trap that must stay silent
test/run.mjs      runs dist on test/fixture, asserts R6/R7 on stdout and the SARIF
.github/workflows/ci.yml   actionlint, node test/run.mjs, and `uses: ./` on test/fixture
```

Order: copy the engine → fixture and `test/run.mjs` failing → wire R2–R4 → bundle → CI → tag `v1`
→ Marketplace listing (Ofri publishes; it is public under the org).

Dogfood: add `uses: ringosec/scan@v1` to `ringosec/lab` and `ringosec/ringosec` CI.

## Verification

`test/run.mjs` fails today because there is no bundle; it passes when one annotation comes from the
fixture and the SARIF lists the same single result twice in a row (R6).

**Check:** `cd scan && npm run build && node test/run.mjs && actionlint`

## Rejected alternatives

- **Docker action:** slower cold start and Linux-only; a Node bundle runs on every runner.
- **Posting a check run through the API:** needs `checks: write` and makes calls under the
  user's token; workflow-command annotations give the same view with zero calls (github-safe.md).
- **Fetching the engine release at run time:** a network call and a supply-chain hop; the committed
  bundle is pinned by the tag the user chose.
- **Waiting for the Rust/oxc engine:** the bundle ships now; the engine swaps behind the same
  `action.yml` later (intent's default).

## Out of scope

- Opening PRs, issues or comments (the upgrade PR is a separate Action and intent).
- The GitHub App path for orgs that won't edit workflows.
- Taint-path text in messages beyond what the rules already emit; that arrives with
  [taint-verdicts](../taint-verdicts/intent.md).
