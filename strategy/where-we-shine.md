# Where Ringo can win fastest (2026-12-13)

**The question is not where our product is today, but how fast Ringo, with its values in
front, can win each area.** Our assets: velocity, vision, trustworthiness (published precision),
PLG, cheap to build (30–40% under, ≥80% margin), and the bet that smarter models make us
cheaper every release. An area is fast to win when the people already there are weak exactly
where we are strong.

**What makes a competitor slow against us** (their structural weakness, not their product):
sales-led (PLG beats it) · opaque scores, no published precision (trust beats it) · expensive
platform (price beats it) · people per customer (models beat it) · market too young for anyone
to own the buyer (velocity beats it).

## Areas, competitors, and how fast we can win

"Win" = the default free tool developers reach for, plus the best published precision, plus
paying buyers. Time is a guess to argue with, not a measurement.

| Area | Who is there | Their weakness against our values | What helps us | Win speed |
| --- | --- | --- | --- | --- |
| **1. MCP servers before install** | Snyk agent-scan (free, needs account), Cisco mcp-scanner, Socket MCP, Smithery (runs Snyk's scan), Glama / Manifold / CraftedTrust grades, Sun (runtime, sales-led) | No one publishes precision (MCPZoo measured 9 scanners at 45.53%); grades are opaque; Sun and Snyk are sales-led | Young market, no owner yet; our engine exists; open rules let registries check us | **Fastest: ~3–6 months** |
| **2. Agent skills and plugins** | Cisco skill-scanner, NVIDIA SkillSpector, Snyk, ClawHub's own checks; MalSkillBench and SkillTrustBench as benchmarks | They hunt malice; few check vulnerabilities with file:line; precision published only by academics | Needs a new engine: MalSkillBench (9e342f0) showed skills are mostly Python and Markdown, and our JS taint rules flagged 0 of 386; skill counts growing fast | **Fast: ~6–9 months**, right after 1 |
| **3. Agent config in repos (CI)** | AgentShield (free), Snyk agent-scan, ghostrules, mcpscan-cli, Hardpoint | All young, none measured; Snyk needs an account | 26% of popular repos already have AGENTS.md / CLAUDE.md; a free Action is PLG by design | **Fast: ~3–6 months** as the free channel; low revenue alone |
| **4. Vulnerability test set for labs and scanner vendors** | MalSkillBench, MCPZoo, SkillTrustBench (academic, one-off) | Academic sets are frozen, label malice or 100 alerts, aren't maintained | Every model release needs re-scoring; our verdicts accrue as a by-product of 1–3 | **Medium: ~9–12 months**, needs volume from 1–3 |
| 5. Registry-wide change history | mcpseal, Snyk hashing, Bernstein (all per install) | Nobody keeps a public history | Pure cron + static files: cheapest thing we can build | **Medium: ~6–12 months**, gated by calendar time, not effort |
| 6. Other agent registries (A2A agent cards, skill hubs) | Almost nobody yet | Market barely exists | First mover with an engine already built | **Fast once demand exists**; watch, don't build |
| 7. Verifying AI-written code in PRs | Snyk, Semgrep, CodeQL, CodeRabbit, Endor | Opaque precision, sales-led, expensive — the same weaknesses | ofri-peretz/eslint exists, but it is a separate project, not Ringo's | **Slow: 2+ years**; buyers and distribution are locked in; enter only through 1–3 |
| 8. Package supply chain / malware | Socket, Snyk, Phylum (Veracode), SecurityScorecard | Socket is PLG, cheap and fast too: weak against none of our values | Little | **Slow**: Socket plays our own game; avoid |
| 9. Runtime protection for agents | Sun, Lakera (Check Point), Prompt Security (SentinelOne), Cloudflare | Sales-led, expensive | Nothing: always-on servers break our cost model | **Not ours** structurally, at any speed |
| 10. Cloud, data and infra posture | Wiz (Google), Orion (DLP), Lava (AI infra graph), Palo Alto | Sales-led, expensive | Nothing: platform war, needs access to customer clouds | **Not ours** |

## Where we shine

**Win order: 1 and 3 together, then 2, then 4 and 5 as the data compounds.** In each, the
people there are sales-led, opaque or academic, and the market is too young for anyone to own
the buyer: our velocity, published precision and PLG are worth the most exactly there. 7 and 8
have competitors with our own strengths (Socket) or locked-in buyers (Snyk, Semgrep): slow wins,
so we reach them only through the agents' door. 9 and 10 conflict with being cheap to build.

**How we'd know we are winning, per area:** precision published above every listed competitor's;
weekly installs of the free tool; first paying registry or platform. Re-scored each landscape tick.

## Check results (2026-12-13, desk research from search snippets; re-verify before quoting)

- **Area 3 sized: a big free channel, crowded with unmeasured tools.** Of 22,854 GitHub repos with
  1,000+ stars, 6,006 (26.3%) have a root AGENTS.md or CLAUDE.md (arXiv 2610.31715, pulled
  2026-10-16). Scanners exist (AgentShield, Snyk agent-scan, ghostrules, mcpscan-cli, Hardpoint);
  none publishes accuracy. G stays ●, but we enter as the measured one, not the first one.
- **Area 4 hypothesis was wrong in part.** Labelled benchmarks exist:
  - MalSkillBench (arXiv 2606.07131): about 7.9k skills labelled malicious or benign; publishes
    scanner precision (Cisco skill-scanner 71.4%).
  - MCPZoo (arXiv 2607.11086): 64.6k MCP servers; per-scanner precision for 9 scanners, 45.53%
    overall, from only 100 hand-checked alerts and 10 CVEs for recall.
  - SkillTrustBench: 5.5k mostly synthetic skills, no scanner results.
  So "first benchmark" is not our claim. Ours is narrower: **vulnerability** verdicts (tool-argument
  taint, file:line, CWE) on real packages, versioned and re-measured every release. They label
  malice, or a thin sample. G for area 4 drops to ◐.
- **Two numbers to reconcile before we claim anything.**
  - Different task: Cisco skill-scanner scores 71.4% on malice (MalSkillBench) and 0.04 on our
    vulnerability sample. Both can be true, so every public claim names its task.
  - Thin margin: MCPZoo's 45.53% scanner precision sits close to our 0.56. Our lead over free tools
    is 7–17× on our sample, but only modest against the field's published number. Raising
    precision (the fewer-false-alarms work) is what makes area 1 defensible.

**Revised focus: unchanged in order (1 → 2 → 3), with 4 reframed** as a maintained vulnerability
corpus that the malice benchmarks lack, and scored against MCPZoo and MalSkillBench, not alone.

## Protocol-neutral reframe (Ofri, 2026-12-13)
MCP is not the foundation: agents may switch to plain API and CLI calls. Areas 1 and 2 merge into
one: **code an AI agent runs on your behalf**, whatever the entry point (MCP tool handler, CLI argv,
HTTP handler, skill script). The engine's core is already protocol-neutral (taint from
agent-controlled input to a dangerous sink); each protocol is just a source adapter. Next adapters,
in order of what survives a post-MCP world: CLI argv, then HTTP handlers, then Python. The edge
findings (writes to an agent-chosen path, services bound to every interface) are not MCP-specific.

## What Ringo builds (2026-12-13)
**Main product: a verdict on code you did not write, before it runs.** `ringosec check <target>`
for any package, CLI, repo or tool an engineer or agent is about to install or execute: does
untrusted input reach a file write, shell, URL fetch or secret? Rule, file:line, CWE, the rule's
published precision. MCP is one input among npm, PyPI, crates, GitHub repos and CLIs.
1. **Now:** CLI + static verdict files for JS/TS packages (engine exists, precision 0.81 measured).
2. **Next:** CLI-argv and HTTP-handler adapters; Python. GitHub Action and SARIF into existing dashboards.
3. **Compounding:** registry-wide, per-version verdict history (the cron already collecting) and
   change alerts by webhook: "the package you use just started writing outside its folder".
4. **Paid:** registries and platforms buying verdicts in bulk; companies buying evidence packs.
5. **Later:** Rust engine (cost per verdict), Go and Rust targets, agent-written rules.
Not ours: runtime agent protection, cloud posture, malware feeds (Socket), whole-repo SAST.
