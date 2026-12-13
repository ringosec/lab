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

## Community adoption: on top of what teams already run (2026-12-13)
Ringo never asks anyone to switch. It plugs into the tools teams and agents already use, makes
their alerts better, and is free with no account at first touch. Replacing other tools happens on
its own: once a team triages through Ringo, its other scanner becomes one more input.

Value 12 (allocate tokens like capital, distribute value everywhere engineers and agents are) sets
the order: put the verdict wherever an engineer or agent already decides, and spend model tokens
only where a deterministic check flagged risk on a package people actually install. Every channel
below serves the same cached verdict, so reaching one more place costs almost nothing.

**Where people meet it, cheapest first:**
| # | Channel | Why it spreads | Proof it is done |
|---|---|---|---|
| 1 | MCP server + agent skill: "is this package or server safe to install or call?" | Agents are the new installers; one line of config | `npx ringosec-mcp` answers in Claude Code and Cursor; weekly downloads |
| 2 | SARIF and OSV output | Shows up in GitHub code scanning and next to Dependabot/Snyk alerts; "your 40 alerts are 3, here are the PRs" | SARIF appears in a test repo's Security tab; `osv-scanner` reads the feed |
| 3 | GitHub Action + npm install hook (the Gate step) | Two lines of YAML | Marketplace listing; repos using it, by code search |
| 4 | Lint rules in plugins people already install | Distribution we already own | Rule ships in a plugin release; weekly downloads |
| 5 | Public verdict page and badge per package | Maintainers with a green badge advertise us; pages get indexed | Pages live for the sampled packages; badges found in READMEs |
| 6 | Upstream fix PRs with tests, not reports | Value first; every merged fix is public proof of precision | Merged fix PRs per month |
| 7 | Precision scoreboard anyone can re-run | "The scanner that publishes its own error rate" | `node scoreboard.mjs` published; outside PRs disputing a label |
| 8 | Community corrections on verdicts | Each correction is ground truth only we hold; it trains the small model | Corrections per week; precision up on the next seed |

**What stays ours:** the latest verdict per version is public and free. History, fix outcomes,
labels and the API at volume are the data moat (see edge-path.md, "What is open and what is ours").

**Adoption signals, before revenue:** weekly active agents on the MCP server, repos running the
Action, badges in READMEs, merged upstream fixes. Paid conversion follows through the Fix step.

**Open decisions, with the default taken:**
- **Programs' licence:** Apache-2.0 (patent grant, enterprise-friendly); data on separate terms.
- **How much data is public:** the latest verdict per version.
- **First wedge:** the MCP server plus SARIF output; badges second.
- **Brand:** a separate `ringosec` npm scope; Interlace links to it.
