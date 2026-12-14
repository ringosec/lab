# How agents adopt Ringo (draft, 2026-12-13)

Agents don't browse or compare vendors. They use what is already in front of them, what works without
signing up, and what returns something they can act on. So we don't market to agents; we stand where
they already are.

## Stand in the path (no choice needed)
- **Install hook:** one line in a repo's agent hooks makes every `npm install x` or `pip install x` the agent
  runs pass through `ringosec check x` first. The agent never chooses us; the repo did, once.
- **GitHub Action:** checks every PR that changes a lockfile, whoever wrote it, agent or human.

## Be the easy answer when an agent does choose
- `npx @ringosec/cli check <pkg>`: no install, no account, no key for the free tier.
- One JSON verdict shape on every surface; exit code 0 safe, 1 unsafe, 2 unsure.
- Every error message names the exact fix, so an agent fixes itself without asking a human.
- Under a second for a cached package, so an agent never skips us to save time.

## Be where agents read
- A ready snippet for AGENTS.md / CLAUDE.md / Cursor rules: "before adding a dependency, run `ringosec check`".
- Plugins and skills for Claude Code, Cursor, Codex, plus an MCP adapter (a thin wrapper, not the base).
- `llms.txt` and plain Markdown docs; examples in public repos, so models learn the command.

## Agentic sales
When an agent hits the free limit, the output tells the human, in one line, what the paid plan adds and
the link. No sales call, no form.

## Measure it (rule 4: a claim needs a number)
An agent-adoption eval: give coding agents ordinary tasks ("add a CSV parser") in fresh repos with and
without our snippet or hook, and count how often `ringosec` runs and whether its verdict changed what
they installed. Track this per agent and per model release.

## Agent-host plugins (Ofri, 2026-12-13)
Meet customers inside the coding agent they already run. Each plugin is a thin wrapper over the
`ringosec` CLI and its verdict JSON, so a new host costs a day, not a product.
- **Claude Code:** plugin with a skill (when to call `ringosec`), a PreToolUse hook that checks
  `npm install`/`add` before it runs, and a `/ringo` command for the weekly fix plan.
- **Codex:** AGENTS.md snippet plus the CLI; MCP server where the user prefers it.
- **Antigravity:** extension or MCP config pointing at the same CLI.
- Order: Claude Code first (our own daily tool, so we dogfood it), then Codex, then Antigravity.
- Proof per host: the agent-adoption eval (agent calls `ringosec` unprompted in ≥ 8 of 10 runs).
