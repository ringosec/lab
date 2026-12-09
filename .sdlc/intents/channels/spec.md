# Design — one data contract, every channel

Intent: [`intent.md`](./intent.md). **Status:** draft.

## Requirements
- R1: `ringosec/spec` holds a JSON Schema for `Verdict` and `DriftRecord`, plus an OpenAPI 3.1 file
  with exactly two GETs: `/v1/verdict/{ecosystem}/{name}/{version}` and `/v1/drift/{ecosystem}/{name}`.
  Responses are static files at those same paths, so a CDN is the API.
- R2: There are four thin SDKs, each exposing `verdict(eco, name, version)` and `drift(eco, name)`.
  Each one is handwritten in under 150 lines against the standard-library HTTP client, and validated
  against the shared JSON fixtures in `spec/fixtures/`.
- R3: `ringosec/action` is a composite GHA that reads the lockfile and `.mcp.json`, calls the
  verdict endpoint per entry, writes SARIF for code scanning, and exits 1 on `block`.
  GitLab, CircleCI and Azure templates call the CLI.
- R4: The `mcp` server exposes the same two calls as tools (stdio, zero dependencies beyond the MCP SDK).
- R5: Contract tests: `spec/fixtures/*.json`, with each SDK's test loading them from a local file
  server and asserting deep equality.

## Design
Order, cheapest first:
1. spec + fixtures
2. sdk-js + cli + action, which together cover the most users
3. mcp
4. python
5. go
6. rust

Each repo's CI runs the shared contract test. `ponytail:` handwritten SDKs, with codegen once the
API passes about 6 endpoints.

## Verification
**Check:** `node spec/contract-check.mjs` runs every SDK's contract test against the fixtures and
exits 0 only if all 4 SDKs, the CLI, the action (via `act`) and the MCP tool return identical JSON.

## Rejected alternatives
- Speakeasy/Stainless codegen: paid and heavy for 2 endpoints. We revisit at 6 or more.
- A hosted API server first: a CDN of static JSON is free and as fast. Workers arrive only for auth
  or rate limits on the paid tier.

## Out of scope
Auth, billing and rate limits (separate intent at the first paid user), Java/.NET SDKs, and a UI.
