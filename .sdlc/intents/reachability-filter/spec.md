# Design: reachability filter for npm dependency alerts

Intent: [`intent.md`](./intent.md). **Status:** draft, awaiting Ofri's spec gate.

## Requirements
- R1: input is a repo path. Alerts come from the lockfile matched against OSV (cached offline copy).
- R2: vulnerable symbols per alert: the advisory's affected functions when listed; else the
  exports changed between the vulnerable and fixed version (parsed, never executed). None → `unsure`.
- R3: parse the repo's own source (not node_modules), follow imports of the package and
  re-exports one level through the repo's modules:
  - `reachable`: a call or reference to a vulnerable symbol, with file:line.
  - `unreachable`: package (or vulnerable subpath) never imported, or imported with no vulnerable
    symbol referenced, and no dynamic access (`pkg[x]`, `require(var)`, `import(var)`, namespace spread).
  - `unsure`: anything dynamic, or use only through another dependency.
- R4: transitive deps are `unreachable` only when no direct dependency on their path is imported
  by repo code; otherwise `unsure` (deeper call graphs later).
- R5: one JSON per repo in the CLI's verdict schema, plus `evidence`.
- R6: a model may turn `unsure` into a verdict only with cited lines; never overrides `reachable`.

## Design
1. `scripts/reach.mjs <repo>` prototype on oxc-parser (the Rust parser the engine uses, so it
   ports directly); Rust port once the band holds.
2. Benchmark: 30 public npm repos with ≥ 5 advisories each, picked by script, seed recorded. An
   independent reviewer labels 100+ alerts by reading code into `data/reach/labels.json`; the
   builder never labels.
3. `scripts/reach-bench.mjs` scores verdicts against labels.

## Verification
**Check:** `node scripts/reach-bench.mjs --labels data/reach/labels.json --min-n 100 --min-drop-precision 0.9 --min-drop-rate 0.4`

## Rejected alternatives
- Full call graph through node_modules: slow and costly for a first cut; `unsure` covers it honestly.
- Model on every alert: breaks value 12; deterministic first.
- Running tests to observe coverage: executes untrusted code; never.
