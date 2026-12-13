# Who pays us, and how they grow with us (draft, 2026-12-13)

## Who we make money from (in order of who we can reach first with PLG)
| # | Payer | Their pain | Why they pay us, not an incumbent | First paid feature |
|---|---|---|---|---|
| 1 | Small and mid software teams (5–100 engineers), heavy agent use, no security hire | Dependencies change daily, agents add packages nobody reviewed, nobody owns security | Too small for Snyk/Wiz sales; per-seat pricing punishes their agent use | Grouped safe-to-merge fix PRs, monthly per repo |
| 2 | Startups facing their first SOC 2 / ISO audit | Auditor asks "how do you manage third-party risk?" | Evidence pack out of what we already run, at a fraction of the cost | Evidence pack |
| 3 | Agent-governance and dev platforms (Pluto, AIR, JetStream, CI/registry vendors) | Need a verdict per package they don't produce themselves | Our verdicts come with published accuracy | Verdict API, per 1,000 verdicts |
| 4 | Mid-market and enterprise security teams | Alert fatigue, slow mitigation across hundreds of repos | Measured precision, fixes closed rather than alerts | Enterprise tier (SSO, audit, policy) — only when they come to us |
Not payers: individual developers and OSS maintainers. They are the free base that brings in #1.

## The expansion ladder (each step is the natural next need of the last)
1. **Check** (free): `ringosec check` before an install; static verdicts.
2. **Gate** (free): install hook + GitHub Action block bad packages in PRs.
3. **Fix** (Team, paid): grouped PRs that are safe to merge, confirmed after merge.
4. **Watch** (Team): real-time alerts on private repos, quiet-fix head start once its accuracy clears the bar.
5. **Prove** (Team / Business add-on): evidence pack for auditors, monthly report.
6. **Govern** (Enterprise): SSO, org-wide policy, audit logs, many repos.
7. **Extend** (later products, same verdict engine): more ecosystems (PyPI, Go, Rust), container base images,
   CI actions and agent skills as dependencies — the same "code you didn't write" problem, sold as add-ons.

Each step uses data the step before already collected, so it costs us little to add and the customer
already trusts the source. Revenue per customer grows by more repos, more ecosystems and higher tiers,
not by more seats.

## What we measure
Free→Team conversion, net revenue retention (target >110%: customers spend more each year),
repos per paying org, ecosystems per paying org.
