# Intent — registry-wide tool drift history

**Status:** superseded by [registry-history](../registry-history/intent.md) (parse-only, 2026-12-13) · **Opened:** 2026-12-09 · **Owner:** `@ofri-peretz`

## What is wanted
An append-only, public, per-version record of every tracked MCP server's tool definitions (name,
description, inputSchema), each with a sha256. A weekly job diffs them and records drift events:
a tool added or removed, a description changed, or a schema widened. Anyone can replay the history.

## Why now
VALUES 8: the moat is history that cannot be copied after the fact. Every week we do not record is
lost for good. Snyk (mcp-scan) and Cisco DefenseClaw pin hashes client-side, per user. Nobody
publishes a registry-wide history (landscape, 2026-12-09). Kill criterion 2 needs this measured:
fewer than 5 meaningful drift events a month across the tracked servers means drift is not a product.

## Affected users and systems
New public repo `ringosec/drift` (data plus the snapshot script) and a GitHub Actions weekly cron.
Untrusted servers run only in a sandbox.

## Constraints
- Starting a server executes untrusted code: Docker, no network, no host mounts, no credentials,
  and a timeout.
- Static JSON only, no database (VALUES 7).
- History is append-only (VALUES 3).

## Success criteria
- Week 0 baseline: tools/list captured for 150 or more of the 200 sampled servers.
- Four weekly runs land in git with a `drift.json` summary each.
- At week 4, `edge.md` states the drift events per month, measured against kill criterion 2.

## Open questions
- Many servers need env (API keys) to start. Does `tools/list` work without them? We measure the
  capture rate rather than guess it.
- Should the registry's own version history (the publish log) count as drift evidence without
  launching anything?
