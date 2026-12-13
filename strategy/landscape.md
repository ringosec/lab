# Landscape and who pays (2026-12-13)

From four web scans, mostly search snippets: treat single cells as provisional. Re-run each tick of
the loop; a row that changes our gap goes into `edge-path.md`.

## Per phase: who is there, and the gap left

| Phase | Who is there | Gap nobody holds |
|---|---|---|
| 1. Before install | Snyk agent-scan (ex-Invariant, free CLI, needs Snyk token), Cisco mcp-scanner / DefenseClaw (free), Smithery runs Invariant's scan on every listing, Glama and CraftedTrust grades (5,154 servers), Docker catalog signing, NVIDIA SkillSpector, Mondoo skill check | **Independent, published precision.** Only self-reported numbers on tiny sets. Scanners agree ~16% of the time (arXiv 2607.11086). Grades publish no rubric. |
| 2. Build and CI | Community eslint plugins (eslint-plugin-mcp-security, -security-mcp), mcpscan-cli, owasp-mcp-scan, Promptfoo red-team (now OpenAI), Semgrep/CodeQL generic taint only | **MCP-shaped taint rules** (tool argument into fs/exec/fetch) from a maintained, measured source. Nobody first-party ships them. |
| 3. Watching for changes | mcpseal, Snyk hashing, Bernstein, kiji-safeguard: all per install or per repo | **Registry-wide public change history.** Not found anywhere. |
| 4. Audit evidence | Credo AI, Holistic AI, Vanta, Drata, Checkmarx (inventory → EU AI Act), Microsoft toolkit (free OWASP mapping) | **Evidence about third-party MCP servers.** Everyone covers your own inventory; nobody says whether what you installed is safe, with proof. |

## Who pays

| Buyer | Why they would pay | Price anchor | Risk |
|---|---|---|---|
| Developers per seat | Convenience | $25–50/dev/month (Socket, Snyk), but free scanners set the floor | Low: competing with free |
| Registries and marketplaces (Smithery, Glama, Docker, official registry ecosystem) | Their trust is their product; the official registry leaves scanning "to the ecosystem" | Data licence, not seats | Smithery already uses Snyk; we win only on measured precision |
| Security platforms (Snyk, Socket, Wiz, Sun-type runtime) | Need MCP coverage as an input, would rather buy than build | Feed licence (VulnCheck, Socket API model) | Long sales cycle; Snyk owns a scanner already |
| Enterprise GRC / AppSec (via Vanta, Drata, Credo) | Evidence on third-party MCP servers for audits | Five figures/yr (Endor median $34.7k) | Needs drift history first; AI security is ~3% of budgets |

**Riskiest assumption:** a registry or platform will pay for precision it can verify instead of using
a free scanner. Cheapest test: publish seed-7/seed-11 precision next to the free scanners' on the same
servers, then offer one registry the feed for free and count whether it gets used.

### First half of that test: seed 7 against the free static scanners (2026-12-13)

These are the 12 packages Ringo judged in seed 7 (seed 11 has no verdicts yet). Every scanner used the same
strict rubric: a finding counts only if it is exploitable at that file:line. Weak findings count against
precision. Findings that already had a Ringo verdict kept it. Independent reviewers with fresh context judged
the rest. Per-finding verdicts are in [data/scanner-compare.json](../data/scanner-compare.json).

| Scanner | Findings | Strict precision | Ringo's 14 real findings it missed | Its real findings Ringo missed |
|---|---|---|---|---|
| **Ringo (seed 7)** | 25 | **0.56** (14 tp) | n/a | n/a |
| Cisco skill-scanner 2.3.3 | 158 | 0.04 (6 tp) | 9 | 0 (its 1 extra tp is the import line for Ringo's onramp :73 finding) |
| mcpscan-cli 0.23.0 | 31 | 0.03 (1 tp) | 13 | 0 |
| eslint-plugin-mcp-security 0.2.5 | 288 | 0.07 on 41 judged; about 0.01 extrapolated | 10 | 0 |
| eslint-plugin-security-mcp 3.0.10 | 0 | n/a | 14 | 0 |

The ESLint plugin's large rule groups were sampled at 12 findings per rule, with the seed fixed at 7. Its three
tp all fall on open-finding-s8 lines where Ringo already has a verdict.

Some scanners did not run. Cisco mcp-scanner behavioral needs a paid LLM key, which is Ofri's call. Cisco
mcp-scanner static, remote and stdio modes, and owasp-mcp-scan, need a running server, and we do not launch
untrusted servers. Snyk agent-scan needs an account. NVIDIA SkillSpector is not published on PyPI or npm.
Mondoo needs cnspec and an account.

**Result:** on these servers Ringo's precision is 8–17× higher than these scanners' (about 40× against the ESLint extrapolation). No free scanner found a
real defect that Ringo missed. The second half of the test, whether a registry uses the feed, is still open.

## Price point (Ofri, 2026-12-13)

**Target: 30–40% below the competitor's price for the same job, at ≥80% gross margin.** That caps
what we may spend to deliver it at 12–14% of the competitor's price (0.6–0.7 × price × 0.2).

| Job | Competitor price | Our price (−30–40%) | Our cost ceiling |
| --- | --- | --- | --- |
| Paid developer seat (if we sell one) | $25/dev/month (Socket, Snyk) | $15–17.50 | ≤ $3–3.50/dev/month |
| Enterprise evidence / feed contract | ~$34.7k/yr (Endor median) | $21–24k/yr | ≤ $4.2–4.9k/yr per customer |
| Platform feed licence | their cost to build and run it | 30–40% below that estimate | ≤ 20% of our price |

The basic scan stays free (the open plugin).
Prices are set from measured cost per verdict, and the margin is on the scoreboard.

## Belief: incumbents cannot out-bleed our price (Ofri, 2026-12-13)

Bigger competitors can lose money to undercut us, but not for long: their costs (sales teams,
platform overhead) don't fall, and ours are structurally low.

**The counter-case we watch:** subsidy by bundling is cheaper than bleeding. Snyk agent-scan is
already free and Socket includes MCP features on every plan, paid for by their core products.
So we don't fight on the price of basic scanning, which is already zero; we price what their
bundle doesn't carry: published precision and the registry-wide history.

**Wrong if:** an incumbent ships verified, published precision at or above ours, for free or
inside a bundle, and keeps it up for 6 months. Checked each landscape tick.

## Public benchmarks (2026-12-13)

| Benchmark | Subset size | Parseable | Our precision | Our recall | Their published numbers |
| --- | --- | --- | --- | --- | --- |
| MalSkillBench, wild malicious vs equal seeded benign (seed 7) | 386 skills (193 + 193) | 18 skills with JS (12 malicious, 6 benign); 91 JS files, 0 parse errors | n/a: 0 flagged (0 TP, 0 FP) | 0/193 = 0% overall; 0/12 on the parseable subset | Cisco skill-scanner precision 71.4% |
| MCPZoo (arXiv 2607.11086), 10 CVEs / 38 servers | not run | not run | not run | not run | 45.53% precision, 24.17% recall (overall, 9 scanners) |

- **We measure a different thing.** Our engine finds tool-argument taint in MCP servers, not malice. MalSkillBench
  skills are mostly Python and Markdown prompts, so a 0 here says "not an MCP server we parse", not "we missed the attack".
  Precision is undefined (nothing flagged). Only 3 skills ship TypeScript and none of it is parsed: the oracle config parses `.js/.mjs/.cjs` only.
- **Subset.** The release has 193 of the 703 wild skills (its own inventory lists 703); the repo is about 1.4 GB, so it was
  sparse-cloned and only the 386 sampled skill directories were fetched. Nothing from it was executed. Engine: eslint-plugin-mcp-sdk-security 2.2.0, `eslint.config.mjs`; a canary on a known-positive file still reports (`bench/canary.mjs`).
- **MCPZoo is skipped.** The paper names the 10 CVEs (Appendix D) but not the 38 servers, and the 100 hand-checked alerts are not released;
  the only public artifact is a query web interface. Recall per CVE cannot be computed on the same servers.
