# What Ringo Security is (Ofri, 2026-12-13)

Ringo lets any organization scale intelligence and cut the time it spends on maintenance and
security, with one loop: **keep the code you didn't write safe and current.**

**Why it matters (Ofri, 2026-12-13):** every hour and token an org spends maintaining code it didn't
write is taken from its roadmap. Ringo takes that maintenance off them, so their people and their
frontier-model budget go to the roadmap instead. That is how Ringo helps an org scale intelligence
(value 12). The pitch: hours and tokens moved from upkeep to roadmap, per repo per month.

| Step | What it does | Who pays the compute | Tier |
|---|---|---|---|
| 1. Find | Rust engine reads the lockfile; one verdict per dependency (malicious, vulnerable, behind, fine) with evidence | Customer's CI or laptop; public verdicts are static JSON on a CDN | Free |
| 2. Filter | Reachability: is the vulnerable code called from this repo? Drops most alerts. Model only on what the deterministic check can't decide | Customer + our model on the flagged few % | Free |
| 3. Fix | Safe upgrades grouped into one PR a week, with evidence (tests pass, API diff unused, reachability); risky ones get their own explained PR. The customer's agent writes code changes from our plan | Customer's CI and agent | Paid |
| 4. Prove | Monthly report: alerts dropped, fixes merged, hours saved, false-alarm rate; doubles as the SOC 2/ISO evidence pack | Ours, from data we already hold | Paid |
| 5. Distribute | Same verdict via CLI, install hook, Action, webhook, agent instructions (value 12) | Near zero per free user | Free |

**Org-facing number:** maintenance hours saved per repo per month (north-star.md).
**Moat:** fix outcomes, meaning which upgrades merged cleanly and which broke builds. Only the fix loop collects them.
**Not now:** quiet-fix head-start alerts (55% precision, data/bench/quiet-fix-confirm.json), dashboards, anything MCP-specific.
**Defaults taken:** npm first on our repos plus 5 friendly OSS repos; one grouped PR a week, criticals at once;
the customer's agent writes the code; sell fix PRs plus the report, priced per active repo.
**Next:** spec for step 2 (reachability filter), the biggest time saving and what makes step 3 trustworthy.

Earlier options this narrows: solutions.md, framing.md.
