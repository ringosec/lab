# ringosec values

These guide every decision in ringosec, in this order when they conflict. They inherit from
[ofriperetz.dev PRINCIPLES.md](https://github.com/ofri-peretz/interlace/blob/main/PRINCIPLES.md).
Rule 1 there ("packages, never services") has exactly one sanctioned exception, and ringosec is it.
Every other rule still binds.

1. **A verdict is evidence, not a score.** Every finding names the rule, the file:line, the tool
   argument that reaches the sink, and the CWE. If we cannot show why, we do not say it. Opaque
   0–100 scores are what we compete against.
2. **Published precision or no claim.** Each rule ships with its hand-verified precision on a
   public, seeded sample of real MCP servers, and a command that reproduces it. A rule under 50%
   strict precision does not reach the oracle. (Baseline 2026-12-09: 4.5% strict. See
   [edge.md](./edge.md).)
3. **Deterministic and replayable.** The same package version gives the same verdict, forever.
   No LLM-as-judge in the verdict path. History is append-only, so anyone can replay a drift claim.
4. **Build in the open.** Repos are public by default. The open layer is the rules, the CLI, and
   the data format. The hosted layer is the history and the freshness, and that is what we sell.
   Private only by a recorded decision (`foundation` is private because it holds strategy).
5. **We never become the thing we flag.** No telemetry on users and no selling who installs what
   (Product 2 is dropped). The CLI works offline against a static snapshot.
6. **Every caller is first-class.** Agents via MCP, CI via exit codes and SARIF, humans via a page.
   Each one gets the same verdict.
7. **Smallest thing that works, then measure.** Static JSON on a CDN before a database, and a
   cron before a crawler fleet. Infra arrives when a measured limit is hit, not before.
8. **The moat is the history, not the code.** Code is open and copyable. A registry-wide,
   per-version record of tool definitions, findings and drift since day one cannot be copied
   after the fact. Every tick adds to it.
9. **A milestone is done when it is public.** A number in a private file does not count.

Kill criteria (from the plan; rechecked every loop tick):
- Strict precision of 50% or more cannot be reached on 20+ hand-verified findings.
- Drift across the tracked servers is fewer than 5 meaningful events per month.

If both hold, ringosec is a feature of our open plugins, not a company.
