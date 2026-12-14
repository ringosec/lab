# Intent: ringosec is built from its own family and proven on it first

**Status:** planned. Precedes the first public CLI release.

## Problem
- There is no ringosec CLI yet. The name is only reserved (`ringosec/ringosec/reserve`: npm, crates.io,
  PyPI), and the engine is a set of lab scripts (`scan.mjs`) that only work on registry tarballs.
- We cannot say how well ringosec works on real code we know. `scan.mjs` lints `.js/.mjs/.cjs` only,
  so on the Interlace family repos (tracked TS/JS files: interlace 426, burgee 1,104, eslint 7,460)
  it lints none of the TypeScript sources.
- The site vendors Interlace components and has already drifted. On 2026-12-14 the topbar lost its nav
  styles because `topbar.tsx` imports a string from a `"use client"` module. That was patched in
  ringosec's copy only; Interlace itself still ships the bug.
- Third parties creep in unnoticed. Ofri's rule (2026-12-14) is to use very few, and to build in
  Interlace anything relevant. Nothing lists or gates them today.

## Outcome
1. `ringosec scan <path>` is a CLI built on burgee. Help, `--json`, schema and MCP all come from one
   definition.
2. `ringosec scan` runs on interlace, burgee and eslint. A public scoreboard line records the counts
   for each: files linted, findings by rule, time, crashes. The per-finding verdicts (real or false
   alarm) stay private. Control band:
   - precision ≥ 90%
   - 0 crashes
   - the eslint repo scans in ≤ 60 s
   - a seeded canary in each repo is always found
3. The site uses Interlace components unchanged from the registry: a diff against the registry is
   empty. Bugs found on the way are fixed in Interlace and pulled back.
4. Every direct third-party dependency of the ringosec repos is listed with a reason to keep it, or
   with the Interlace package that will replace it. A check fails when an unlisted one appears.

## Out of scope
- Fix PRs (reachability-filter and the weekly PR are their own intents).
- Ecosystems other than npm.
- Replacing ESLint or the TS parser now. They are listed under outcome 4, and replacing them is its
  own intent.
- Publishing the CLI to npm, which is Ofri's call at release.

## Domain terms
- **Dogfood scoreboard**: the per-repo counts line in `data/dogfood.jsonl`.
- **Family**: the Interlace repos (PRINCIPLES.md) plus Ringo's.
- **Third party**: any package not published from an Interlace or Ringo repo.
