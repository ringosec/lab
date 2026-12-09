# Design — landscape watch

Intent: [`intent.md`](./intent.md). **Status:** draft.

## Requirements
- R1: `LANDSCAPE.md` has a table with one row per competitor and these columns: ships, publishes
  precision (y/n + link), registry-wide history (y/n), deterministic verdicts (y/n), price, source
  URL, checked date.
- R2: Below the table, an "Edges" section lists each of our claimed edges and the competitors
  closest to it.
- R3: A weekly scheduled task (local `scheduled-tasks`, 1 research subagent capped at 500 words)
  re-checks each row's source. It appends a dated change log, and writes `edge closed: <edge> by
  <competitor>` at the top when one closes.
- R4: Head-to-head: run Snyk agent-scan and Cisco mcp-scanner on the seed-42 sample where they run
  without accounts. Record overlap and unique findings in `edge.md`. If either needs an account,
  queue it for Ofri.

## Design
`LANDSCAPE.md` plus `check-landscape.mjs`, which parses the table and fails on a missing URL, a
missing date, or a date more than 14 days old.

## Verification
**Check:** `node check-landscape.mjs --max-age-days 14`

## Rejected alternatives
- A dashboard or database of competitors: a sourced Markdown table answers the question (VALUES 7).

## Out of scope
Pricing strategy, and positioning copy.
