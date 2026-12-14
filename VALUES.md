# ringosec values

**Mission (Ofri, 2026-12-13):** disrupt security by building the pipelines and infrastructure that let
future frontier models shine, in the open, with great velocity and vision, as an exponential
productivity multiplier: each model release and each outside contributor makes the same small team
produce more verified verdicts, not need more people.

**Not the new, the great (Ofri, 2026-12-13):** we sell relief from deep, lasting pain, not novelty.
The pains every security team has had for twenty years and still has:
1. **Noise.** Scanners bury the few real bugs under false alarms; triage eats the team. Our answer:
   published precision, every finding with file, line and the path that proves it.
2. **The same old bugs.** Untrusted input reaching a file write, a shell, a URL fetch or a secret
   (OWASP Top 10 since 2003). Our answer: deterministic taint verdicts.
3. **Code you did not write.** Dependencies, vendors and now AI-written and AI-run code. Our answer:
   verdicts on third-party code before it runs.
4. **Time from knowing to fixing.** Our answer: a verdict precise enough to act on without triage.
AI agents and MCP are amplifiers of these pains, not the pain. We lead with the pain.

**We bet on proven problems. Old problems, solved much better and cheaper (Ofri, 2026-12-13).** We pick problems that have
survived every era of the software industry (mainframe, web, cloud, mobile, now agents) and solve
them far better at a far lower price. A problem that only exists in one era may vanish with it;
we do not build for it. Test for any new area: was this a problem ten years ago, and will it be in ten?

**Ringo Security (@ringosec) lives anywhere engineers and agents live (Ofri, 2026-12-13).**
CLI, API, docs, webhooks, SDKs, CI, editors, package managers, agent tools: we go to them, they
never come to us. Each surface is a thin adapter over one verdict format (strategy/devex.md).

**Budget (Ofri, 2026-12-13):** Ringo runs on $500-600 a month in total, patiently. Every design
choice must fit it: static files over servers, free CI on public repos, model tokens only where a
deterministic check cannot go. We are not afraid of competitors; our assets are different.

**Fast engine, low-level language (Ofri, 2026-12-13):** the tooling world is moving engines to Go and
Rust for speed (oxc, Biome, Ruff, uv, esbuild, Turbopack). Ringo's engine follows: the hot path
(parse, taint, verdict) moves to Rust, starting from oxc's parser, while rules stay as data. Speed is
not a feature here; it is the cost model. A verdict that runs 10-50x faster is what keeps cost per
verdict falling and prices 30-40% below incumbents. The same shift is a target: more of the code
agents run is Go and Rust CLIs, so those get source adapters after JS/TS and Python.

**Not built on a protocol (Ofri, 2026-12-13):** Ringo does not bet on MCP or any other trend. Agents
may move from MCP to plain API and CLI calls; the risk stays the same: input an agent controls
reaching a dangerous action (file write, shell, network, secret) in code the agent runs for you.
Ringo checks that path in any code an agent invokes (MCP tool, CLI, API handler, skill script).
MCP is one entry point among several, never the product.

**Bootstrapped, so time is not the constraint (Ofri, 2026-12-13):** we take no outside money and
answer to no investor clock. A path qualifies if it scales, builds an unfair advantage and a clear
moat, and is valuable to organizations; how long it takes does not disqualify it. Slow-compounding
assets (registry-wide history, a maintained test set, published precision over time) are preferred
exactly because funded competitors cannot wait for them.
The only outside money we accept is a life-changing sum (on the order of a couple million dollars)
paid to the founder for a percentage, with the operation unchanged: no board control, no growth targets, no change to values, pricing, openness or pace. Money
that comes with conditions on how Ringo runs is declined. No VC or angel rounds, at least for now.

**Go-to-market (Ofri, 2026-12-13):** product-led growth and agentic sales only. No sales department,
no outbound, no manual selling. A human joins only when a serious customer comes to us. Every buyer
path (verdict lookup, CI Action, pricing, checkout, evidence pack) must work self-serve, end to end.

These guide every decision in ringosec, in this order when they conflict. They inherit from
[ofriperetz.dev PRINCIPLES.md](https://github.com/ofri-peretz/interlace/blob/main/PRINCIPLES.md).
Rule 1 there ("packages, never services") has exactly one sanctioned exception, and ringosec is it.
Every other rule still binds.

## How we win (business)

A. **Velocity is our edge, and our most important asset.** We pick whatever ships this week over
   what scales next year, and we keep the build cheap. A change that slows the loop needs a
   measured reason. We do not try to be impossible to copy: anything we ship can be copied. The
   bet is that a competitor would rather acquire a team that out-ships them every week than keep
   chasing it. Velocity is the thing we show them, so we measure it and publish it.
B. **PLG.** Free, no-signup first use in under a minute, and paid when a team needs freshness,
   history or volume. No sales motion is required to start.
C. **We sell data.** The product is the verdict and drift record, not a dashboard. Everything else
   is a channel to it.
D. **Meet customers wherever they work.** We ship through every state-of-the-art DevEx channel:
   - SDKs in each main org language: npm, Python, Rust, Go.
   - GitHub Actions and the major CI/CD systems built in.
   - MCP for agents, a CLI, an API, and a static snapshot.
   All of them come from one data contract, so adding a channel costs a day, not a quarter.

E. **We dogfood Interlace OSS.** Today's prototype verdict engine borrows ofri-peretz/eslint, Ofri's separate open-source project, used like any third-party OSS: it is not Ringo's product, and Ringo's engine will be its own. The UI is
   Interlace UI, and the way we work is the Interlace AI-SDLC. When ringosec needs something Interlace
   lacks, we fix it upstream in Interlace first. Every gap we close helps both: Interlace gets a real
   paying user, and ringosec inherits the fix for free.

## How we earn trust (product)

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
   **The license varies per component** and is a recorded decision for each: open development does
   not mean one license for everything (permissive for the rules and CLI; the data and history may
   carry a different one).
   **Why open is core, not a tactic:** We have fewer people, less money and a smaller AI budget than anyone we compete with. Building
   in the open is how we get more of all three: contributors and agents write rules, users re-run
   our checks, and everyone can watch how fast we ship. The scarce resource we manage is tokens,
   so we measure how well we spend them (cost per shipped intent, per verified verdict).
5. **We never become the thing we flag.** No telemetry on users and no selling who installs what
   (Product 2 is dropped). The CLI works offline against a static snapshot.
6. **Every caller is first-class.** Agents through whatever they already use (CLI, hooks, instructions, MCP among them), CI via exit codes and SARIF, humans via a page.
   Each one gets the same verdict.
7. **Smallest thing that works, then measure.** Static JSON on a CDN before a database, and a
   cron before a crawler fleet. Infra arrives when a measured limit is hit, not before.
8. **The edge is how fast we ship, not what cannot be copied.** Code is open and copyable, and we
   expect it to be copied. The registry-wide, per-version history of tool definitions, findings
   and drift grows with every tick, but it is a product of shipping fast, not a wall to hide
   behind. Nothing is justified by "no one else can do this".
   **Open-security risks, handled on purpose:** a finding in someone else's server is disclosed
   to its maintainer before it is public; detection rules are open, the per-server verdict feed
   and history follow their own license; we assume attackers read our rules and ship faster.
   **Being copied is expected. Our greatest assets are velocity, vision and trustworthiness**:
   a copier gets today's code, not where we are going next, how fast we get there, or the record
   of measured, honestly published precision that makes people believe us.
9. **A milestone is done when it is public.** A number in a private file does not count.
10. **Lower price, always, from lower cost.** A low budget is a mental model, and our prices follow
   it. We run on static files, crons and a small token budget, so we price 30–40% below the
   competitor for the same job and still keep a gross margin of at least 80%, measured from what
   each verdict costs us to make. Cost per verdict must fall every quarter; the price follows it
   down. A price we can only hold by losing money breaks this value.
**Timeless need, whoever the caller (Ofri, 2026-12-13).** We serve a need that holds whether people
or agents use us three years from now. Revenue never depends on someone visiting our site: every
paid thing must still earn when its only caller is an agent. Lessons behind it:
strategy/open-core-lessons.md.

**Trustworthy sources only (Ofri, 2026-12-13).** Ringo is inspired by, and acts on, trustworthy
information only: primary sources (CVE/NVD, OSV, GitHub advisories, vendor and maintainer statements,
peer-reviewed or reproducible research, our own measured data), and practitioners and first-party
engineering writing with a track record (for example Matt Pocock, claude.dev, the Anthropic
engineering blog, WorkOS, Clerk, Vercel, shadcn). Every claim we publish links its
source; a claim we cannot source is not published. Rumor, unsourced posts and vendor marketing can
start a question, never settle one.

11. **We bet on proven problems.** We build only for problems that have survived every turn of the
   software industry (untrusted input, code you did not write, noise, slow fixes). A new problem
   tied to one technology can vanish when the industry turns, taking the product with it. Test for
   any new area: was it a problem ten years ago, and will it be one in ten?
12. **Allocate tokens like capital, distribute value to scale intelligence.** Puzzle-solving is
   being commoditized; the leverage now is spending compute where it creates the most value and
   getting that value to where it is used. In our area of focus this means:
   - **Spend:** deterministic checks run on everything because they are almost free. A model spends
     tokens only where the checks flag risk, and only on packages people actually install. Every
     token buys a verdict, a fix or a measurement; a token that buys none of those is waste.
   - **Measure the spend:** cost per verdict and cost per merged fix are tracked like capital
     returns, and the spend goes where they are lowest (compute.md, north-star.md).
   - **Distribute:** a verdict nobody sees is worth nothing. One verdict, delivered everywhere
     engineers and agents already are (CLI, hook, Action, webhook, agent instructions), at zero
     marginal cost for free users.
   - **Compound:** each stronger model makes every token buy more, so the work is built to swap in
     the next model and pass the saving on as lower prices.

## How we know (every value is measured)

The values are what drive the company, so each one has a number. Two numbers sit above them all:
**free-tier adoption** and **revenue**. A value with no number is a slogan; if a row reads "not
yet", getting that number is the next piece of work on it. Adoption is counted from what we see
anyway (request counts, installs, issued keys), never from who the user is (rule 5).

| Driver | Number | Source |
| --- | --- | --- |
| Free-tier adoption | weekly verdict requests; weekly distinct API keys; npm + Action installs | CDN/API counts, npm, GitHub. Not yet |
| Revenue | MRR, paying teams, free→paid conversion | Stripe. Not yet |
| Low price | our price vs the incumbent's for the same job; cost to produce one verdict; gross margin per verdict | pricing page, usage logs. Not yet |
| A Velocity | intent→shipped lead time; PRs merged per week; median PR open→merge | git + `gh`. Not yet scripted |
| A Token allocation | AI spend per shipped intent; AI spend per verified verdict; precision gained per $ | usage logs + `check-precision.mjs`. Not yet |
| A Open leverage | outside contributors and agent-written rules merged per month; forks; re-runs of our checks by others | `gh`, npm. Not yet |
| B PLG | seconds from zero to first verdict, no signup | CI smoke test. Not yet |
| C Data | servers × versions with a verdict; tick freshness (hours) | `node scoreboard.mjs` |
| D Channels | channels live (npm, PyPI, crates, Go, GHA, CI, MCP, CLI, API); days to add one | release log |
| E Dogfood | Interlace PRs merged that ringosec needed | `gh` search |
| 1–3 Trust | strict precision per rule on ≥20 hand-verified findings | `check-precision.mjs`, trend in `node scoreboard.mjs` |
| 5 No telemetry | user-identifying fields collected (must stay 0) | data contract review |
| 11 Proven problems | share of rules mapped to a CWE that predates 2015 (target 100%) | rule metadata. Not yet |

Kill criteria (from the plan; rechecked every loop tick):
- Strict precision of 50% or more cannot be reached on 20+ hand-verified findings.
- Drift across the tracked servers is fewer than 5 meaningful events per month.

If both hold, ringosec is a feature, not a company.

## The bet under all of it (Ofri, 2026-12-13)

Frontier models keep getting smarter. We build the infrastructure that lets them shine, not
work they will make obsolete: ground-truth verdicts, the precision harness (`check-precision.mjs`),
the drift history and deterministic checks. **Models propose; deterministic checks verify and
measure.** Every model upgrade then lowers our cost per verdict and raises precision without
hiring, which is how "cheap to build" compounds into velocity, vision, PLG and trust.
Don't hand-tune what the next model will do better; build what lets any model be measured.
