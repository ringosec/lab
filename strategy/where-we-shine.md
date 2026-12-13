# Where Ringo shines (2026-12-13)

An area fits only if our values are an advantage there, not just allowed. The filter, from VALUES.md:

| Test | From value |
| --- | --- |
| E: the answer can be evidence (rule, file:line, replayable), not a score | 1, 3 |
| P: precision can be hand-verified and published | 2, 9 |
| O: being open helps us more than it helps a copier | 4, 8 |
| S: self-serve, no people per customer (PLG, 30–40% under, ≥80% margin) | 6, 7 |
| M: each smarter model makes us cheaper or better | the bet |
| G: no incumbent publishes measured precision there | landscape.md |

## Candidate areas

Score: ● strong, ◐ partial, ○ fails. Competitor notes are from landscape.md and the scanner
comparison (a81146a); rows marked *hypothesis* are not yet checked.

| Area | E | P | O | S | M | G | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **1. MCP servers before install** (today) | ● | ● | ● | ● | ● | ● 0.56 vs 0.01–0.07 | **Shine: lead** |
| **2. Agent skills and plugins** (Claude skills, Cursor rules, IDE extensions, hooks): third-party code and instructions an agent runs | ● | ● | ● | ● | ● | ● Cisco skill-scanner scored 0.04 on our sample | **Shine: next**, same engine, more packages |
| **3. Agent config inside a repo** (AGENTS.md, CLAUDE.md, MCP config, hook scripts, permissions): a CI check that flags injected instructions and over-broad permissions | ● | ● | ● | ● free Action | ● | ◐ *hypothesis*: few tools, none measured | **Shine: channel**, the free PLG entry |
| **4. The verified corpus itself**: ground-truth verdicts sold or licensed to model labs and scanner vendors to measure their models | ● | ● it *is* precision | ◐ corpus under its own licence | ● | ● every new model needs scoring | ● *hypothesis*: no public MCP security benchmark | **Shine: the bet made into a product** |
| 5. Registry-wide drift history | ● | ◐ precision of "meaningful change" | ● | ● | ◐ | ● nobody keeps one | Shine, but needs months of data first |
| 6. A2A agent cards and other agent registries | ● | ● | ● | ● | ● | ● *hypothesis*: too early to have scanners | Later: same oracle, when volume exists |
| 7. Verifying AI-written code in PRs | ● | ● | ● | ● | ● | ○ Snyk, Semgrep, CodeRabbit | Not head-on; our open plugins are enough |
| 8. Package supply chain (typosquats, malware) | ◐ | ◐ | ● | ● | ◐ | ○ Socket strong | Avoid |
| 9. CI/GitHub Actions hardening | ● | ● | ● | ● | ◐ | ○ zizmor free, StepSecurity | Avoid |

## Where we shine

**"Third-party code and instructions that AI agents trust": MCP servers, then skills and
plugins, checked in CI through repo agent config.** One engine, one data format, one precision
harness covers 1, 2 and 3; 4 is the same verified data sold to the people building the models.
Every row passes all six tests, and each is cheap because it is static analysis plus hand-checked
verdicts, which smarter models make faster.

**Kill signal per area:** an incumbent publishes measured precision at or above ours there for
6 months (checked each landscape tick).

## Cheapest next checks

1. Area 2: run our engine and Cisco skill-scanner on 12 popular skills or plugins; same scoring as a81146a.
2. Area 3: count public repos with AGENTS.md / CLAUDE.md / `.mcp.json` (GitHub code search) to size the free channel.
3. Area 4: search for any public MCP or agent-tool security benchmark; if none, our seed-7/11 verdicts are the first.
