# DevEx as the edge, for developers and agents (2026-12-13)

Budget: $500-600 a month in total. Everything below has to fit it, so every design leans on static
files, free CI for public repos, and model tokens spent only where a deterministic check cannot go.

## One verdict, three callers (same JSON everywhere)
`ringosec check npm:<pkg>@<version>` (CLI), `GET /v/npm/<pkg>/<version>.json` (static file on a CDN),
and the same call as an agent tool. Same input, same verdict, same bytes: agents can cache and trust it.

## For developers
1. **Zero setup.** `npx ringosec check <pkg>` with no account, no key, no telemetry. Answer in under a
   second for anything already in the registry history (a static file lookup).
2. **Every finding proves itself.** File, line, the path from input to the dangerous call, and the
   rule's published precision beside it ("this rule is right 81% of the time").
3. **A fix, not a ticket.** Each finding carries a patch where one is safe to suggest.
4. **Suppress with a reason, in one line.** The reason is kept and counted, so suppressions feed
   back into precision instead of hiding noise.
5. **Fits where they already look.** Exit codes, SARIF for GitHub/Sonar/Snyk dashboards, a one-line
   GitHub Action.

## For agents
1. **Verdict first, evidence on request.** A short allow/deny/review answer with a reason in a few
   hundred tokens; the full path only when asked. Tokens are the agent's budget.
2. **A pre-run check.** "Is it safe to run X@version?" in one call before install or execution.
3. **A closed loop.** Agent applies the patch, re-runs the check, gets exit 0. No human in the loop
   for the common case.
4. **Agents write rules.** Rules are data with fixture tests; an agent proposes a rule plus cases,
   CI measures its precision on the seeded sample, and it ships only above the bar.
5. **Discoverable.** llms.txt and a stable, versioned schema, so a new agent uses Ringo without docs.

## Why this is an edge, not polish
- Static verdict files cost near zero to serve, so the free tier scales without hurting the budget.
- Incumbents built for humans in dashboards; their output is long, paged and behind a login. Being
  agent-native from day one is hard to retrofit onto a 15-year-old product.
- Precision beside every finding is the one thing they cannot copy without exposing their noise.

## Measure it
Time from `npx` to first verdict; tokens per agent verdict; share of findings fixed without triage;
agent-proposed rules accepted per month. Each goes on the scoreboard.

## Velocity that compounds with each model (Ofri, 2026-12-13)
Stronger frontier models will arrive; we build so each one multiplies our output on the same budget.
- **Model-agnostic harness.** Models propose findings, rules and patches; deterministic checks
  verify them. Swapping the model changes nothing else.
- **Re-score each new model within a day of release** on the seeded sample (precision, tokens per
  verdict, cost per verdict). Switch only when it wins on the numbers.
- **A standing queue of intents with Checks.** A stronger model clears more of it per day, so velocity
  rises without hiring; measured as intents shipped per week on the scoreboard.
- **Never rely on one model's quirks** (prompts tuned to one vendor), so the upgrade is a config line.

## Be wherever people and agents already work (Ofri, 2026-12-13)
The CLI is `ringosec`. One verdict engine, many surfaces, each a thin adapter over the same JSON:
- **CLI:** `ringosec check`, `ringosec scan`; npm, cargo, Homebrew, a single static binary (Rust).
- **API and docs:** the static verdict files plus an OpenAPI description and llms.txt, so docs
  readers and agents both get them.
- **Events and webhooks:** a verdict changed for a package you use (drift, new finding) fires a
  webhook and a GitHub check; registries can subscribe to new-version verdicts.
- **SDKs:** thin typed clients (TypeScript, Python, Go, Rust) generated from the schema, not hand-kept.
- **Where they already are:** GitHub Action and App, pre-commit and lefthook hooks, editor
  diagnostics via SARIF/LSP, package-manager install hooks, agent tool (MCP today, whatever comes next).
Order: CLI and static files first (cost $0), then GitHub Action, then webhooks, then SDKs. A surface
ships only when its adapter is generated from the schema, so each new one is days, not weeks.

## Naming (Ofri, 2026-12-13)
Every package lives under the `@ringosec` scope: `@ringosec/cli` (installs the `ringosec` binary),
`@ringosec/sdk`, `@ringosec/github-action`, `@ringosec/rules-*`, and so on. Registries without
scopes use the same prefix: `ringosec-<name>` on crates.io and PyPI, `ringosec/<name>` on GitHub.
