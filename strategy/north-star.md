# North star metric (draft, 2026-12-13)

We may never be a classic platform: most use is an agent calling `ringosec` or a CI step reading our
verdict. So the north star counts outcomes in someone's code, not visits, seats or logins.

## North star
**Risky dependency changes stopped or fixed per week** — bad packages blocked before install, plus
vulnerable versions replaced by a merged fix, across all users, free and paid.

Why this one:
- It is the value itself, for an agent (a bad install avoided) and for an engineering leader (exposure closed).
- It grows with adoption (more repos), with depth (more fixes merged) and with quality (only true
  findings lead to blocks and merges; false alarms get overridden and don't count).
- It can't be gamed by noise: an alert nobody acts on adds nothing.

## Inputs (what we work on to move it)
| Input | Who it serves | Measured as |
|---|---|---|
| Weekly active repos (any check, hook or Action) | Agents, CI | Distinct repos calling us per week (anonymous hash, opt-out) |
| Agent share of calls | Agents | Calls marked from an agent environment |
| Precision | Everyone | Share of blocks/flags later confirmed; published monthly |
| Fix merge rate | Engineering leaders | Fix PRs merged ÷ opened |
| Time to fix | Engineering leaders | Median hours from advisory (or our flag) to merged fix |
| Cost per 1,000 verdicts | Us | compute.md |

## Guardrails (must not get worse while the north star rises)
False-alarm rate, builds broken by us (target 0), cost per free user, monthly churn of paying orgs.

## Business metric beside it
Monthly recurring revenue and net revenue retention. The north star leads; revenue follows it with a lag.

## Telemetry rule
Counting needs data, and a security tool that phones home loses trust. The CLI sends only anonymous counts
(no package lists, no code, no org names), says so on first run, and one flag turns it off. Paid features
measure from our own side, where the work already happens.
