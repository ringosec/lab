# Design — registry-wide tool drift history

Intent: [`intent.md`](./intent.md). **Status:** superseded by [registry-history](../registry-history/spec.md).

## Requirements
- R1: Two evidence layers. Layer A, free: the MCP Registry's own per-publish history (334,874
  versions on 2026-12-09), diffed for package-version and remote-URL changes. Layer B, sandboxed:
  `tools/list` per server.
- R2: The layer B sandbox is `docker run --rm --network none --read-only --memory 512m --pids-limit 128`,
  with a 20-second timeout, no env, no mounts. It installs the exact npm version inside the image
  build step, which is the only step with network, and then runs it offline.
- R3: Each snapshot records `{server, pkg, version, capturedAt, tools:[{name, sha256(description),
  sha256(inputSchema)}], descriptions}`. It is written to `snapshots/<yyyy-ww>/<pkg>.json`, and
  existing files are never rewritten.
- R4: The weekly diff writes `drift/<yyyy-ww>.json` with events of type `tool-added`, `tool-removed`,
  `description-changed`, `schema-widened` (a new property, or a type relaxed) and `version-bumped`.
- R5: It runs as a GitHub Actions weekly cron in the public repo `ringosec/drift`. It commits data,
  with no other storage.

## Design
1. Create `ringosec/drift` (public): `snapshot.mjs`, `diff.mjs`, `Dockerfile.runner`, and
   `.github/workflows/weekly.yml`. Sample: the same 200 seed-42 servers.
2. Week 0: run locally once (Docker), and record the capture rate. If fewer than 150 of 200 respond
   without env, record that number and add a layer-A-only track instead of chasing keys.
3. Weeks 1–4: the cron runs. `check.mjs` counts weeks and events.

## Verification
**Check:** `node check.mjs --min-baseline 150 --min-weeks 4`
This exits non-zero until 4 weekly diffs exist. Its output is the drift-per-month number for
kill criterion 2.

## Rejected alternatives
- Postgres or Supabase for history: git is append-only, public and replayable, at zero cost (VALUES 7).
- Running servers on GH-hosted runners with network: untrusted code with egress.
- Scraping Glama or Manifold for history: their data, their terms, and not replayable.

## Out of scope
Remote (HTTP/SSE) servers, which need a network policy design first; PyPI servers; alerting.
