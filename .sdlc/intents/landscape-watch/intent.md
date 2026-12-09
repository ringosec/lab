# Intent — landscape watch

**Status:** review · **Opened:** 2026-12-09 · **Owner:** `@ofri-peretz`

## What is wanted
A dated, sourced `LANDSCAPE.md` in foundation that records, per competitor (Snyk agent-scan / mcp-scan,
Cisco mcp-scanner / DefenseClaw, Socket MCP, Endor endor-check, Manifold, Glama, Dominion,
CraftedTrust, mcpseal, Docker MCP catalog):
- what they ship
- whether they publish precision
- whether they keep registry-wide history
- price
A weekly scheduled pass appends changes and flags any competitor that closes one of our edges.

## Why now
Our claimed edges (deterministic, explained verdicts; published precision; public history) are only
edges while nobody else has them. The 2026-12-09 scan lives in chat only (rule: hand off through files).

## Affected users and systems
`foundation/LANDSCAPE.md` (private) and one scheduled task.

## Constraints
- Every claim has a source URL and a date.
- No outreach to competitors.
- The loop's GitHub API budget is a few calls per week.

## Success criteria
- LANDSCAPE.md exists with every listed competitor, each row sourced.
- A weekly task updates it and writes "edge closed: <which>" when a competitor ships a matching feature.
- Benchmark: Snyk agent-scan and Cisco mcp-scanner are run over the same 200-server sample, and
  overlap and unique findings are recorded.

## Open questions
- Do Snyk agent-scan or Cisco mcp-scanner need accounts or keys to run? Creating accounts is Ofri's call.
