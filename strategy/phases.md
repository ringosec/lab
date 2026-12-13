# Where in the security lifecycle we play

**Decided:** 2026-12-13. Every phase we enter runs on the same rules and verdict data, so one speed-up
improves all of them (VALUES A). Each phase has one number that shows it improving; `node
scoreboard.mjs` prints the ones we can count today and appends them to `data/scoreboard.jsonl`.

| Phase | What we sell | Number that shows it improving | Today |
|---|---|---|---|
| 1. Choosing what to install (lead) | Verdict per MCP server or skill: CLI, SDKs, MCP tool | strict precision per release; servers × versions with a verdict | 0.56 (seed 7, n=25); 200 servers |
| 2. Build and CI (free channel) | Ringo's own free CLI + GitHub Action | weekly installs; Action installs | not yet (the 1,498/week was ofri-peretz/eslint, not Ringo) |
| 3. Watching for changes | Public registry-wide drift history | meaningful drift events per month across tracked servers | not yet (drift-history intent) |
| 4. Evidence for audits (paid, later) | Evidence packs built from 1–3 | paying teams, MRR | not yet |

Out: runtime gateways or proxies (crowded, a hosted service, breaks "packages, never services"),
and incident response (no data edge; a verdict change becomes a phase 3 alert instead).

Order: 2 feeds 1, 1 needs 3 for freshness, and 4 turns 1–3 into revenue after three months of
drift history. Precision is published with every release: no competitor publishes theirs.
