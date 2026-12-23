# Intent — public status page

**Status:** review · **Opened:** 2026-12-17 · **Owner:** `@ofri-peretz`

## Problem
A customer whose check fails has no way to tell whether the fault is theirs or ours. Nothing public says
whether ringosec.com, the entitlement API, checkout or the `ringosec/scan@v1` Action are working, and
nothing records when they last were not. We learn about an outage when a customer tells us.

## Outcome
- ringosec.com/status shows each of the four parts as Working or Down, since when, and an incident
  history (start, end, what failed).
- A part going down turns a GitHub Actions run red, so we hear first.
- It stays free and needs no new account.
- Checkable: `node scripts/status.mjs` in `ringosec/ringosec` exits 1 when any probe is down
  (`SITE=https://ringosec.invalid node scripts/status.mjs` must exit 1) and 0 when all are up.

## Out of scope
- `status.ringosec.com` as its own host (needs a GitHub Pages setting and a DNS record, Ofri's).
- Creating a real Checkout Session in live Stripe: the probe sends bad input and expects a 400.
- Email or SMS alerts: no email address exists yet.
- Latency graphs and uptime percentages.

## Domain terms
- **Probe:** one HTTP request (or the Action run) whose answer says a part is up or down.
- **Incident:** the span from a probe's first failure to its first success after it.
- **Heartbeat:** the once-a-day write of `status.json` when nothing changed, so the page shows a fresh
  "last recorded" time and the repo stays active.
