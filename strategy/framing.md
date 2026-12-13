# How we frame Ringo (draft, 2026-12-13)

**One line:** Ringo closes vulnerabilities in the code you did not write, before the world hears
about them.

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

Until the numbers exist the public line is the measurable version: "Ringo tells you about
vulnerabilities in your dependencies a median of N days before the advisory, and closes them in
M hours." N and M are filled from data, never estimated.
First proof: backtest the quiet-fix flag on past GHSA fixes (would we have flagged the fix release
before the advisory?).
