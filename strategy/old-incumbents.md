# Old scanner incumbents: how we avoid a head-on fight (2026-12-13)

Concern (Ofri): new scanner ideas are attractive, but the space has incumbents 10-20 years old.

| Incumbent | Since | Strength we cannot match | Structural weakness we can use |
|---|---|---|---|
| Fortify, Checkmarx, Veracode | 2003-2006 | Enterprise contracts, compliance checkboxes, every language | Sales-led, priced per app or seat, noisy, slow; precision never published |
| SonarQube | 2008 | Installed in most CI pipelines, quality plus security | Security is a side product; rules tuned for code quality, not taint |
| GitHub CodeQL | 2006 (Semmle) / 2019 | Free on public repos, owns the platform | Paid per active committer on private repos; queries slow and hard to write |
| Snyk | 2015 | Developer brand, dependency DB, distribution | SAST bought in (DeepCode); precision unpublished; per-seat pricing |
| Semgrep | 2020 | Fast, rules as data, big community | Restricted its rules licence in Dec 2024; competitors forked it (Opengrep) |

## Where we do not fight
General SAST across a whole codebase, compliance checkbox scanning, dependency CVE lookup. They
win there on distribution and contracts, and their margins can absorb a price war on it.

## Where their age is the weakness
1. **Precision is their liability.** Their revenue rests on not publishing it. We publish ours per
   rule; they cannot follow without exposing years of noise.
2. **Code you did not write, before it runs.** They scan your repo. We give a verdict on third-party
   code (the dependency, the CLI, the server an agent runs) before install. No seat to sell there.
3. **Cost structure.** Sales teams, per-seat pricing, JVM-era engines. Rust engine plus no sales team
   is what lets us sit 30-40% below and still keep margin.
4. **Open by default.** Semgrep closing its rules licence showed the market wants open rules; the
   Opengrep fork proved it. We stay open, so we inherit that trust instead of fighting it.

## How we stay out of their way
- Ship as a complement first: SARIF output into their dashboards (GitHub, Sonar, Snyk ingest SARIF).
  We become a source they show, not a replacement they must fight.
- Compete on one measurable axis at a time: precision on a named bug class, published.
- Kill line: if an incumbent publishes per-rule precision on third-party code within 12 months, our
  wedge narrows to price and speed; re-score where-we-shine.

## Can Wiz or Snyk out-run us by copying? (2026-12-13)
No guarantee is possible: they can copy any single feature. What we can do is pick moves that cost
them more to copy than they cost us.
| Move | Why it is hard for them | Honest limit |
|---|---|---|
| Price per issue closed | Cuts into revenue per seat and per workload; their sales plans pay on seats | They can run it as a side offer |
| Published accuracy per check | They would have to publish it for every product, and every weak number becomes public | They can publish selectively |
| 30–40% cheaper at ≥80% margin | Their cost includes sales teams and large organisations | Bundling can make our slice free for them |
| Customers they do not serve | Small teams and self-serve fall below their minimum deal size | That segment pays less |
| A dated record of being first | Verdicts stamped when they happened cannot be redone later | Registry history itself can partly be rebuilt |
| Speed of decision | A one-person team ships in hours; they have release trains and approvals | They also use AI; the gap shrinks |

**Signal to watch:** if either ships outcome pricing plus published accuracy, our edge narrows to
price and speed. Check on each landscape pass.
