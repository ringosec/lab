# How we frame Ringo (draft, 2026-12-13)

**One line (aim, not yet a public claim):** Ringo closes vulnerabilities in the code you did not
write, before the world hears about them.

**Messaging rule:** every public sentence is one we can prove today, with the number linked.
The line above becomes public only when the numbers below back it.

| Stage | What we may say | Backed by |
|---|---|---|
| Today | "On npm, the fix for a vulnerability ships a median 22 days before its advisory. Ringo is built to close that gap." | data/bench/advisory-lag.json (100 advisories, 2026-09/12) |
| After the backtest | "Ringo would have flagged X% of these fixes, a median N days before the advisory, with Y% of flags correct." | data/bench/quiet-fix-backtest.json |
| After live running | "Ringo flagged X% of fixes a median N days early; customers merged them in a median M hours." | live data, dated |

Words we do not use until measured: "before anyone", "every", "guaranteed", "zero false alarms".

**For:** teams and their coding agents who ship on open-source code, below the size where
Wiz and Snyk send a salesperson.

**The proven problem:** third-party code is most of every codebase; fixes land weeks before
advisories (npm median 22 days, data/bench/advisory-lag.json); scanners bury teams in alerts.

**What we do:** watch every release as it lands, decide what really reaches *your* code, and send
a few safe-to-merge PRs. Confirm it is closed. Keep the evidence.

**Why us:** we are paid for issues closed, not for findings or seats; our accuracy is public;
we are 30–40% cheaper; and we get faster with every new model.

**Not:** a cloud platform, an AI-agent security product, or a scanner that sells alerts.

## How we keep the promise
The line makes three claims. Each needs a mechanism and a number we publish, hit or miss.
| Claim | Mechanism | Published number | What we do not promise |
|---|---|---|---|
| **Before the world hears** | Read every release; flag quiet security fixes; our own research | Hours ahead of the public advisory, per case | Every case. Some advisories land same day |
| **Closes** | Grouped safe PRs; a failing fix splits out; confirm after merge | Median hours from alert to merged and confirmed | Merging for them; the team still merges |
| **Code you didn't write** | Dependency graph per customer; per-org reach score | Share of alerts that were really reached | Their own code (reported, not the product) |

**Quiet-fix backtest (2026-12-13).** A cheap publish-time flag (release-note keywords, diff touching validation, escaping, regex, path, URL and prototype handling, small patch bump) was scored on 83 GHSA fix releases and 208 same-package, same-year releases with no advisory (75 npm packages; threshold picked on one half by package, reported on the other). Held-out half (40 fixes, 100 non-fixes): precision 45% (base rate 29%), recall 38%. The 15 fixes it caught were flagged a median 467 hours (about 19 days) before the advisory, at least 67 hours ahead. Verdict: a miss as a stand-alone flag. It finds fewer than half of the fixes and more than half of its flags are noise; the lead time is real but only for the cases it catches. Small sample, one package set, GitHub notes missing for a third of the fixes. Data: `data/bench/quiet-fix-backtest.json`. A model confirm pass (local qwen2.5-coder 7B asked whether each flagged release fixes a vulnerability; $0, about 3 minutes) lifted held-out precision from 45% to 55% (12 of 22) but cut recall from 38% to 30%; median lead 473 hours. Better precision, fewer catches: not enough to promise. Data: `data/bench/quiet-fix-confirm.json`.

Until the numbers exist the public line is the measurable version: "Ringo tells you about
vulnerabilities in your dependencies a median of N days before the advisory, and closes them in
M hours." N and M are filled from data, never estimated.
First proof: backtest the quiet-fix flag on past GHSA fixes (would we have flagged the fix release
before the advisory?).

**Current definition:** see product.md (Ofri, 2026-12-13): this is what Ringo is.
