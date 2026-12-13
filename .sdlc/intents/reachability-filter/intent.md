# Intent: drop dependency alerts whose vulnerable code the repo never reaches

**Status:** planned. Step 2 of the Ringo loop (strategy/product.md).

## Outcome
For an npm repo, Ringo marks each vulnerable-dependency alert `reachable`, `unreachable` or
`unsure`, with the evidence (import chain and call site, or why none exists). Teams only act on
`reachable` and `unsure`. This is the largest single cut in maintenance and security time, and the
grouped fix PR (step 3) needs it to say which upgrades are urgent.

## Why now
Free scanners report every advisory that matches the lockfile; most never touch the vulnerable
function. Dropping those is the value an org feels first, and it runs on their CI at no cost to us
(value 12).

## Control band
- Dropped-alert precision ≥ 90%: of alerts we call `unreachable`, at least 90% truly are.
  Calling a real one unreachable is the dangerous error, so this bar comes first.
- Drop rate ≥ 40% of all alerts on the benchmark repos, else not worth the complexity.
- Cost: deterministic for everything; a model only on `unsure`, ≤ $0.01 per repo scan.

## Out of scope
Fix PRs (step 3), other ecosystems, runtime analysis, executing any package code.
