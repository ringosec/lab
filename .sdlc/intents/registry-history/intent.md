# Intent — registry-wide MCP history, parse-only, daily

**Status:** review · **Opened:** 2026-12-13 · **Owner:** `@ofri-peretz`

## Problem
The moat (VALUES, "Bootstrapped": slow-compounding assets) is a public, per-version history of MCP
tool definitions that nobody else keeps. Every day we do not record is lost for good: npm keeps old
tarballs, but nobody keeps what the tools *said* on the day they shipped, with a hash that proves it.
Today we record nothing. Measured 2026-12-13: the official MCP Registry lists 334,874 server versions,
21,609 npm packages in 100,785 versions; npm search for `keywords:mcp` reports 107,948 packages.
The earlier [`drift-history`](../drift-history/spec.md) design runs each server in Docker to call
`tools/list`. That executes untrusted code, needs a sandbox we have not built, and has not started.

## Outcome
- A GitHub Actions cron runs daily and commits `data/history/YYYY-MM-DD.json`. Each entry is one
  server version: its tarball sha256 and the tool names, descriptions and inputSchemas found by
  *parsing* the tarball's files. Nothing from a tarball is installed, extracted to disk or executed.
- `node drift.mjs <older.json> <newer.json>` prints every changed tool definition (added, removed,
  description changed, schema changed) and exits 0.
- Checkable: `git log --oneline -- data/history | wc -l` grows by one a day, and the Check in
  [`spec.md`](./spec.md) passes.

## Out of scope
- Running any server, `tools/list` over stdio or HTTP, remote-only (HTTP/SSE) servers.
- PyPI, Docker images and other non-npm registries (registry entries without an npm package are
  counted, not fetched).
- Verdicts on the recorded tools, alerting, a website. History first; readers come later.
- TypeScript-only packages whose tarball ships no JS: recorded as `extract: "no-js"`, not parsed.

## Domain terms
- **Server version**: one `(npm package, version)` pair; the unit of history.
- **Tool definition**: `{name, description, inputSchema}` as written in the package source.
- **Drift**: a tool definition that differs between two server versions of the same package.
(foundation has no GLOSSARY.md yet; these move there when one exists.)
