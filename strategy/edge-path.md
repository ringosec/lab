# A viable, fast path in a crowded market

**Written:** 2026-12-13, from a read of five company sites (sources linked per row). Decisions here
are reversible; the measured numbers in `scoreboard.mjs` decide whether we keep them.

## What the five do

| Company | Sells | Motion | Touches MCP / agent tools | Publishes measured accuracy |
|---|---|---|---|---|
| [Sun](https://sun.security) | Runtime control of agent tool calls | Sales-led, demo | Yes: names unvetted tools, skills and MCPs as supply-chain risk | No |
| [Orion](https://orionsec.io) | Intent-based DLP across endpoints, SaaS, AI tools | Sales-led | AI tools only, no MCP | Claims "5% FP", no method |
| [Lava](https://lava.security) | Security graph for neocloud / AI datacenter infra | Sales-led, interactive self-check | No | No |
| [Wiz](https://wiz.io) | Cloud security graph + AI agents that fix | Sales-led | Inventory of agents and MCP servers | No |
| [Snyk](https://snyk.io) | Developer-first AI security platform | Free entry + sales | Governs agents, packages, MCP servers | No |

## The gap our values fit

1. **Nobody publishes measured accuracy.** Orion's claim has no method; the others make none. Ours
   is a committed, reproducible number per release (VALUES 1–3). That is the one claim a
   competitor cannot make without doing the work we already do.
2. **Everyone sells the platform; nobody sells the MCP verdict as data.** Sun, Wiz and Snyk all
   need "is this MCP server or tool safe?" as an input to their runtime, graph or inventory. Each
   would build it themselves, slowly, as a side feature.
3. **Four of five are sales-led.** A free, no-signup verdict in a minute (VALUES B) is a channel
   they do not compete on.

## The path: be the verdict supplier, not another platform

Fast, because it needs no platform, no runtime agent and no sales team to start:

1. **Developers, free (now):** the open plugin + a GitHub Action + `npx ringo check <server>`.
   Number: npm downloads and Action installs.
2. **The verdict feed (next):** versioned JSON per MCP server and version, with rule, file:line,
   argument, sink, CWE, and the release's published precision. Free for public use; paid for
   freshness, history and volume (VALUES C). Number: weekly verdict requests, paying teams.
3. **Platforms as customers (then):** Sun-, Wiz-, Snyk-shaped companies consume the feed for their
   MCP coverage instead of building it. Each integration is revenue and makes us the reference
   source, which is also the acquisition case (VALUES A): they buy the team that ships verdicts
   faster than they can.

**Not doing:** runtime gateways, DLP, cloud graphs, demos-first sales. Each is a platform war against
funded incumbents and slows the loop.

## What to copy
- Lava's interactive self-check as the front door: paste an MCP server name, get its verdict.
- Snyk's meeting developers in their coding assistant: ship the verdict as an MCP tool too.
- Wiz's PR-opening fixer, later: a verdict that comes with the patch.

## How we know it is working
| Step | Number (scoreboard) | Kill or rethink when |
|---|---|---|
| 1 | npm weekly downloads; Action installs | flat for 8 weeks after the Action ships |
| 2 | verdict requests/week; strict precision per release | precision < 0.7 on a fresh seed |
| 3 | platform integrations; MRR | no platform pilots 6 months after the feed is public |

## Evidence from the first precision loop (2026-12-13)

- **Precision moves when we work on it, and we can show it.** One build dropped 9 of 11 known false
  alarms on seed 7 and kept all 14 real findings. A competitor quoting "5% false positives" cannot
  show a before/after on named packages; we can, per release.
- **Verdicts are a two-way check.** The deterministic rule caught a wrong human verdict
  (open-finding-s8 `tools.js:2654`: the regex guard sat in the other branch). A finding with its line
  is something a buyer can re-check; an opaque score is something they must trust.
- **An independent reviewer catches our own over-suppression.** The fresh-context review of this
  build found 8 shapes where a fix for a false alarm could hide a real bug. Fixing those before
  release is the same loop pointed the other way: recall is measured, not assumed.
- **Speed of the loop is the asset.** Intent to measured fix took one day. That cycle time, not any
  single rule, is what a platform buying us would be buying (tracked on the scoreboard).

## The compounding edge: cost per verdict (Ofri, 2026-12-13)

If our cost per verdict keeps falling faster than incumbents can cut theirs, a lower price becomes
an advantage they cannot answer: they would have to rebuild how they operate, not just reprice.
It holds only while three things are true, each on the scoreboard:
1. **Cost per verdict falls every quarter** (open contributors, agent-written rules, static infra).
2. **Precision does not fall with it**: a cheap verdict nobody trusts is worth nothing in security.
3. **Volume grows**: a low price needs many buyers; a flat buyer count with low prices is a slow death.

## What makes someone bet on us (Ofri, 2026-12-13)

The only outside money is a founder sale of a share (VALUES), so someone has to choose to bet on
Ringo. We never pitch; the bet comes from what they can already see in public:
- **Value:** organizations using it (installs, CI runs, paying buyers on the scoreboard).
- **An approach worth betting on:** published precision, falling cost per verdict, and the
  registry history no one else holds, all reproducible from the open repo.
- **Pace:** the commit and release record shows velocity without a deck.

Likely bettors are the companies already buying agent security (Snyk, Socket, Cisco, F5, Palo Alto,
SentinelOne) or people who use the product. Both judge us by the same public numbers, so the work
that wins customers is the same work that attracts the bet; nothing extra is built for it.

## Why anyone would use us over free scanners (2026-12-13)
Measured on the same packages (strategy/competitors.md, seed 7 / seed 11 strict precision):
Ringo 0.56 / 0.81; Cisco skill-scanner 0.04 / 0.04; mcpscan-cli 0.03 / 0; eslint-plugin-mcp-security
~0.01 / 0.05. Free scanners are free to run and expensive to read: 20-30 false alarms per real bug.
Reasons, strongest first: (1) a verdict you can act on without triage; (2) before install, with no
setup, in one call an agent can afford; (3) history: what changed in this version; (4) price.
Honest gap: no user has chosen us yet; precision is measured on one bug class in JS only. Proof
we owe: zero-to-verdict under a second, and the same precision table on Python and CLIs.

## Against lint rules and the LLMs orgs already run (2026-12-13)
- **Lint rules** run on your own repo, at commit time. They never see the 90% of the app that is
  dependencies and tools pulled in later. (Today's prototype runs ofri-peretz/eslint rules, a separate project and not Ringo: the engine is not the edge.)
- **Claude Code and other LLMs** can find these bugs, and will get better. But each run is paid per
  token, gives a different answer each time, publishes no precision, and nobody runs it on every
  version of every dependency before install. A verdict computed once and shared is ~free to reuse.
- **So we are not their rival; we are their tool.** The LLM asks Ringo first (cached, deterministic,
  cheap) and spends its own tokens only on what Ringo marks for review. That is the bet: models shine
  on top of ground truth.
- **Honest edge case:** for a team's own code, an LLM review may be enough. That is not our market.
- **Proof owed:** run Claude Code's security review on the same seed packages; compare precision,
  $ per package and time against Ringo. If the LLM wins on precision at under $0.05 a package, our
  value shrinks to the shared cache and history.

## What the LLM baseline changes (seed 11, 2026-12-13)
"Ringo" in these benchmarks is the prototype verdict pipeline, which today runs ofri-peretz/eslint
rules (a separate project, not Ringo).
One plain LLM review of 20 packages (data/bench/llm-review-seed11.json): 19 of our 25 true positives,
none of our 6 false positives, 7 findings we missed (5 re-checked real). About $0.04 per package.
So "better results than an LLM" is **not** our edge on a single package; the LLM matched our precision
and found things we did not. What still holds, and is now the claim to test:
- **Cost and repeatability at registry scale:** our verdict is deterministic and near $0; an LLM pass
  is ~$0.04 per package per version and differs run to run. Re-checking every version of every package
  is where that gap compounds.
- **The pair beats either alone:** deterministic rules find candidates cheaply, a model confirms and extends.
  Next check: rules + model on the same 20, against each alone.
- **History:** a model reviews today's code; it does not know what changed since the last version.
- Ship the 7 missed patterns back as rules (the scanner learns from the model, the Rust/rules-as-data path).
Indicative only: one run, 20 packages, non-random sample.

## Rules plus model (seed 11)
Same 20 packages, ground truth 30 items (25 Ringo TPs + 5 re-checked-real LLM-only). Raw data: data/bench/pair-review-seed11.json.

| Setup | Reported | Precision (strict) | Recall | Est. cost |
|---|---|---|---|---|
| Ringo alone | 31 | 0.81 (25/31) | 0.83 (25/30) | $0 |
| LLM alone | 20 | 0.90 (18/20) | 0.80 (24/30) | ~$0.75 (20 pkgs) |
| Ringo + model | 31 | 0.84 (26/31), 1.00 if 5 unchecked extras are dropped | 0.87 (26/30) | ~$0.67 (model on 8 pkgs) |

The confirm pass kept 24 of 25 TPs and rejected all 6 FPs (30 of 31 agree with labels; it lost open-finding-s2 server.mjs:244, a judgment call). The extend pass added 2 ground-truth finds and 5 unchecked ones, all in one package. Rates: $3.75/M input, $15/M output, $0.30/M cached; token counts are estimates, no counter.

The pair is a little better than either alone on recall, but the LLM keeps the best precision and the gain is one or two findings; the extend pass cannot reach packages Ringo does not flag. Indicative only: one run, 20 packages, non-random sample, and the reviewer read the LLM baseline before the extend pass.

## What we charge for (Ofri, 2026-12-13)
Lint rules are free (ofri-peretz/eslint among them, a separate open-source project that is not Ringo),
so rules alone are never what we sell. Rules are only the cheapest way to produce findings. We charge for three things no one else outside the org does better:

| Paid value | What it means | How we measure it |
|---|---|---|
| **Quality of data** | Verified verdicts (rules + model + human spot-check), published precision, per-version history | Precision and recall per rule on a fixed ground-truth set; share of verdicts confirmed |
| **Pace** | Time from a new package version or advisory to a verdict in the customer's hands | Median hours from publish to verdict; from advisory to affected-org alert |
| **Mitigation** | The org fixes it faster than with any other tool: exact file:line, a patch or safe version, a PR | Median time from alert to fix merged at the customer; share of alerts with a ready fix |

Test for any paid feature: does it raise one of these three numbers? If not, it belongs in the free layer.

## Revealing is one job; speed of data is the moat (Ofri, 2026-12-13)
Ringo helps orgs **solve** security issues. Revealing them is one part of that, done by open-source
engines Ringo builds itself (not borrowed ones). The engines are open, so they are not the moat.
**The speed of the data is.**

Speed here means the time from an event to a verified, usable answer in the org's hands:
- a new package version is published → verdict;
- an advisory or exploit goes public → every affected org is told, with the file:line and a fix.

Why it is hard to copy, and what each part needs:
| Part | Why a rival cannot just match it | What we must build |
|---|---|---|
| Always-on pipeline | Speed needs every version checked as it lands, not on request | Registry watch (the daily history cron is step one) moving to minutes |
| Cost per verdict near $0 | Re-checking everything on every release only pays at our cost | Rules first, model only to confirm (the pair test) |
| Data already in hand | Knowing which orgs use what lets us alert in minutes, not after a rescan | Per-version history plus what each customer depends on |
| Measured, published | A speed claim with no number is a slogan | Publish median publish-to-verdict and advisory-to-alert hours |

The number to watch: **median hours from publish (or advisory) to verdict.** Not measured yet.
Next: record it on the daily history run, then tighten the cron until it falls.

## Low budget: programs plus small open models, the data is the sauce (Ofri, 2026-12-13)
Every result above (verdicts, fix plans, the three mitigation lanes) must come without frontier
models. Frontier models are fine for building Ringo, not for running it.

| Layer | Does | Runs on |
|---|---|---|
| **Programs we build (open source)** | Parse, trace taint, match rules, diff releases, group fixes, run tests: everything that can be deterministic | CPU, cron, static files |
| **Small open-weight models in Docker** | Only the judgment calls: confirm a finding, classify a release as a quiet fix, pick the cheapest viable fix path | One container image, CPU or a cheap GPU, pinned model and prompt |
| **Frontier models** | Writing the programs and rules; labelling the ground truth; never per-verdict | Our dev time only |

**Why the data is the secret sauce:** the programs and the model image are public, so anyone can run
them. They cannot run them on history they don't have:
- **Per-version verdicts kept over time.** A copy started today has no past.
- **Labelled ground truth:** every tp, fp and weak call with its reason. This trains and grades the
  small model, and is what makes our precision checkable.
- **Fix outcomes:** which grouped PRs merged, which split, which got reverted. This tells us which
  lane a fix belongs in.
- **Speed:** a verdict minutes after publish needs the pipeline already running on all of it.

**What is open and what is ours (Ofri, 2026-12-13):**
- **Open:** the programs and the protocols they speak. We prefer standard, open protocols (OSV, SARIF,
  CycloneDX/SPDX, MCP), so anyone can read and plug into what we build.
- **Ours:** the data, kept in our own cheap, effective store and served through those protocols.

**What the customer gets:** a clear view of where they are vulnerable, detection, and fixes that land
with the least friction to their own goals. The org spends less of its time maintaining the open
source it depends on, and more on its own roadmap.

The loop: programs find → small model confirms → labels feed back → the small model gets better on
the data only we have.

**First test, cheap:** rerun the confirm pass (above) with a small open-weight model in Docker,
using the seed-7 and seed-11 labels as ground truth. The bar: confirm-pass precision within a few
points of the frontier run, at near-zero cost per verdict. If it holds, the low-budget plan holds.

**Result (2026-12-13): fails as is, and shows where the line between program and model goes.**
`qwen2.5-coder:7b` (Ollama, Apache-2.0) on an M4 Pro, one prompt, no tuning, 56 labelled findings
(`bench/small-model-confirm.py`, `data/bench/small-model-confirm.json`):

| | Real findings kept | False ones dropped | Precision after |
|---|---|---|---|
| Frontier, seed 11 | 24 of 25 | 6 of 6 | 0.96 |
| 7B model, seed 11 | 12 of 25 | 5 of 6 | 0.92 |
| 7B model, seed 7 | 10 of 14 | 11 of 11 | 1.00 |

- **Cost:** $0, 13 minutes for all 56, 3.5 to 6 seconds per finding.
- **It filters noise well** (16 of 17 false findings dropped), so precision is in range.
- **It drops too many real ones:** 17 of 39, against the frontier's 1 of 25. Recall is the bar it misses.
- **14 of the 17 drops are path traversal**, with reasons like "path.resolve prevents traversal".
  That is wrong, and it is exactly the kind of fact a program settles: is there a root check
  between the tool argument and the write? So the fix is to move that question into the program
  and give the model only what a program cannot decide. Then rerun, and try a larger open model
  (14B to 32B) before calling it.

**Second try, same day: program decides the path root, the 7B model the rest** (`bench/path-root-check.py`):

| Seed | Real kept | False dropped | Precision after |
|---|---|---|---|
| 7 | 11 of 14 | 11 of 11 | 1.00 |
| 11 | 24 of 25 | 5 of 6 | 0.96 |

- **Together, 35 of 39 real kept** (frontier: 24 of 25 on seed 11), at $0. Close to the bar.
- **The program check** is a text match: a root or allowed-dirs check near the sink, a strict
  name allowlist like `^[\w-]+$`, or a central allowed-dirs guard in the file.
- **Tuned on the same labels it is scored on.** Its first version kept every real finding but
  passed 6 false ones; the allowlist and central-guard patterns were added after seeing them.
  So this is not a result until it holds on a fresh seed.
- **The 3 model misses are 2 transport-hardening findings and 1 command injection.** Transport
  binding is also a fact a program can settle (listens on 0.0.0.0, no host or Origin check), so
  it moves to the program next.

## Against Wiz, Snyk and SonarQube: what Ringo can do better (2026-12-13)
They have years, teams and distribution. We do not fight them on what they already do well:
- **Wiz:** cloud posture and runtime, agentless, sold top-down to security teams.
- **Snyk:** known-vulnerability matching across dependencies, a large advisory database, a free tier
  that leads into enterprise sales.
- **SonarQube:** quality and security of *your own* code, self-hosted; deeper security analysis sits
  in paid editions.

Where each is structurally slow, and Ringo can be better:
| Where | Incumbents today | Ringo |
|---|---|---|
| **Time to first value** (adoption) | Wiz: cloud connect plus a sales cycle. Snyk: account and token. SonarQube: a server to run. | One command, no account: `npx @ringosec/cli check <pkg>`. First verdict in seconds. |
| **The window before an advisory** | Matching known CVEs waits for an advisory to exist | A verdict on every new version as it lands, before anyone files an advisory |
| **Code you did not write** | Sonar reads your repo; Wiz sees your cloud | Third-party packages, tools and skills, checked before install |
| **Fix, not alert** | Findings queues and dashboards | Exact line, safe version or patch, a ready PR; measured time to fix |
| **Published numbers** | No public per-rule precision or advisory latency | Precision, publish-to-verdict hours, time to fix: public and dated |
| **Price** | Per-seat, sales-led | 30–40% lower, self-serve, agents can buy |

The honest risk: all three can add any one row. What they cannot easily do is all of them at once
without breaking a sales-led model priced per seat. That is the bet.

The first number to prove: **how long the window before an advisory really is.** If new malicious or
vulnerable versions usually get a public advisory within hours, that row is weak. If it takes days,
it is our opening. Measured next (data/bench/advisory-lag.json).

**Measured advisory lag (2026-12-13, data/bench/advisory-lag.json).** Advisories published in the
last 90 days, npm publish times from the registry, no package installed or downloaded. Malicious
packages (OSV MAL-*, 136 measured of 150 sampled, 14 skipped because the registry no longer serves
them): median 71 h from publish to advisory, p25 4 h, p75 973 h (about 40 days), p90 5,823 h, and
40% were listed within 24 h. Vulnerabilities (GHSA, 100 sampled): median 535 h (22 days) from the
fixed release to the advisory, p25 291 h, p75 1,330 h, p90 2,367 h, none within 24 h. Only 14 of 100
had a first affected version recent enough to time (median 1,461 h), so that figure is thin. What it
means for the row: the window is real but bimodal. Malicious-package reporting is fast for the 40%
caught within a day, and the long tail is mostly old packages reported late, so our edge there is
the median day or three and the tail, not "before anyone knows". For vulnerabilities the weeks-long
gap after a fix is where the row is strongest. This measures public advisories only, not how long a
bad version sat unreported or unexploited.
