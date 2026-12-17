# Design — status page from a scheduled GitHub Actions check

Intent: [`intent.md`](./intent.md). **Status:** review.

## Design
- **Shape:** in `ringosec/ringosec`, one script `scripts/status.mjs`, one workflow
  `.github/workflows/status.yml` (`cron: '*/15 * * * *'` plus `workflow_dispatch`) and one client page
  `app/status/page.tsx`. Node stdlib only, no new dependency, no secret, $0.
  1. The workflow runs `ringosec/scan@v1` on `scripts/` (`continue-on-error`) and passes its outcome to
     the script as `SCAN`.
  2. The script probes `GET /` (200), `GET /api/entitlement?org=ringosec-status-probe` (200,
     `active: false`) and `POST /api/checkout` with bad input (400, before Stripe is called). One retry
     after 5 s before a probe counts as down.
  3. It updates `status.json` (components, incidents newest first, last check) on the orphan `status`
     branch, committing only on a change or once a day, so history is not 96 commits a day.
  4. The page fetches `raw.githubusercontent.com/ringosec/ringosec/status/status.json` at view time, so a
     new result needs no deploy. CSP `connect-src` allows that one host.
  5. A probe down fails the run: GitHub's failed-run notice is the alert.
- **Rejected:**
  - Cloudflare: no free status page; Health Checks need Pro (0 checks on Free).
  - Better Stack (free: 10 monitors, 1 page) and Instatus Starter (free: 15 monitors at 2 min, 1 page, no
    custom domain): both work, both need a new account and hold our history outside our repos. The gain
    (2-minute checks, hosted page) is not worth an account while traffic is near zero. Revisit if a
    customer asks for an SLA.
  - Committing `status.json` to `main`: every change would redeploy the site and clutter history.
- **Known limits:**
  - GitHub delays scheduled runs under load and disables cron in a public repo after 60 days with no
    activity. Whether commits to the non-default `status` branch count is not documented; the daily
    heartbeat is the mitigation. If the workflow is ever disabled, the page's "last recorded" time goes
    stale and shows it.
  - The scan probe proves the Action runs and passes on our own `scripts/`; it does not test the
    entitlement call from a private repo.

## Steps
1. `status` branch with a first `status.json` (done 2026-12-17).
2. Script, workflow, page, CSP host and footer link: PR `feat/status-page` in `ringosec/ringosec`.
3. `foundation/strategy/third-parties.md`: GitHub row and CSP line name the status workflow.
4. When `TESTING.md` lands on `main` (branch `test/billing-suite`), add a row for `scripts/status.mjs`.

**Check:** `node scripts/status.mjs` (in `ringosec/ringosec`) exits 1 when a probe is down; prove the
failing side with `SITE=https://ringosec.invalid node scripts/status.mjs`.
