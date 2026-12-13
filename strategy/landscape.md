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

## Price point (Ofri, 2026-12-13)

We price below the incumbents because our cost structure is lower, not as a discount. Starting
anchors to beat, per buyer: developer seats under Socket/Snyk's $25/dev/month (or free, since the
open plugin is the seat product); the verdict feed priced per server or per query, well under a
platform's cost to build it; enterprise evidence packs well under Endor Labs' ~$34.7k median.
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
