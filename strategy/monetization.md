# Monetization strategy (draft, 2026-12-13)

Rule from VALUES: we charge for quality of data, speed and fixes; never for rules or the engine,
which stay open. Self-serve and agent-served only; 30–40% below incumbents; at least 80% margin.

## Free forever: the adoption engine
- `ringosec` CLI, install hook, GitHub Action, on any repo.
- Verdicts on every package, including known advisories.
- **Malicious-package blocks, always free and immediate.** Holding back a malware alert for money would
  break the trust we sell. Never paywalled.

## What is paid: what gets better as the moats grow
| Paid feature | Which moat it sells | Why someone pays |
|---|---|---|
| Quiet-fix alerts before the advisory | Dated release history, accuracy ledger | Weeks of head start (npm median gap 22 days); free users learn at advisory time |
| Per-org reach score | Fix outcomes | Only the issues that reach your code, not a list of 400 |
| Grouped safe-to-merge PRs plus confirmation | Fix outcomes | Engineering time saved, measurable per PR |
| Evidence pack for auditors (SOC 2, ISO) | Accuracy ledger | Replaces manual audit prep |
| Verdict API / feed | All of them | For platforms that gate agents and need a verdict per package or server |

## How we price: monthly, not per seat
The goal is recurring monthly revenue. The default plan is a monthly subscription; everything else is an add-on.
Seats break when agents write the code; an agent is not a seat, and seat pricing taxes the customer for
using agents. We price by what is protected and what is fixed:
- **Teams:** per active repo per month, card checkout, no call. Target: 30–40% below what the same team
  would pay Snyk or Socket per developer.
- **Outcome option (later, add-on):** per issue closed (PR merged and fix confirmed), with a monthly cap, so the bill only
  grows when we delivered.
- **Platforms:** usage-based API, priced per 1,000 verdicts, key issued on signup.
- **Enterprise:** only when one comes to us; same product, plus contract terms.

## Agentic sales
The upgrade path is inside the product: when a free user would have benefited from a paid feature, the
output says so once, with the evidence ("this fix shipped 19 days before its advisory; paid plans would
have alerted you on day 0") and a checkout link. Agents pass it to their human; no sales team.

## Possible first paying customers
1. Small teams already using the free Action (conversion from inside the product).
2. Agent-governance platforms (Pluto, AIR, JetStream) that need verdicts they don't produce: feed customers.

## What must be measured before prices are set
Free-to-paid conversion, the cost per repo per month (compute.md), and how many quiet-fix alerts a typical
repo would get a month. If that last number is near zero, the head-start feature can't carry a price.

## What keeps people paying every month
A monthly bill survives only if every month shows value. Each customer gets a monthly report: alerts
received before the advisory, issues closed, hours saved, false alarms. If a month shows nothing, they cancel,
so the number of useful alerts per repo per month is the one to measure first.

## Status of the head-start feature (2026-12-13, measured)
The rules-only quiet-fix flag scored 45% precision and 38% recall on held-out npm data (n=140 releases,
data/bench/quiet-fix-backtest.json), with a median 19.5-day lead when it hits. Not good enough to charge for.
A local 7B model confirm pass on flagged releases (data/bench/quiet-fix-confirm.json, $0, 3 min) moved held-out
precision 45% -> 55% but recall 38% -> 30% (12 of 22 kept were real); the gain is within noise at this sample size.
Still not sellable. Next: a larger sample (more packages, a year of releases) before tuning anything further;
until then the head-start alert stays out of the paid pitch and paid value rests on fix PRs, the per-org view and evidence.
