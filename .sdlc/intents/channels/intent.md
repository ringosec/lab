# Intent — one data contract, every channel

**Status:** review · **Opened:** 2026-12-09 · **Owner:** `@ofri-peretz`

## What is wanted
A team can get a ringosec verdict for an MCP server or package from wherever it already works:
- `npm i`, `pip install`, `cargo add` or `go get` an SDK
- a GitHub Action, or a GitLab CI, CircleCI or Azure Pipelines template
- the MCP server, the CLI, or plain HTTPS GET of static JSON
Every channel returns the same verdict for the same input, because all of them are generated from
one versioned data contract.

## Why now
VALUES A–D (Ofri, 2026-12-09): PLG, velocity, selling data, and meeting customers anywhere. Fixing
the contract before the verdict data is final costs almost nothing. Retrofitting it across 4 SDKs
later costs a quarter.

## Affected users and systems
New public repos under `ringosec`:
- `spec`: JSON Schema plus OpenAPI
- `sdk-js`, `sdk-python`, `sdk-rust`, `sdk-go`
- `action`: the GitHub Action
- `cli` (in the JS SDK)
- `mcp`
Static data is served from a CDN (GitHub Pages or Cloudflare). There is no server until a paid tier
needs auth.

## Constraints
- VALUES A: the SDKs are generated, not handwritten. One schema change regenerates all four.
- Each SDK has zero runtime dependencies beyond its language's standard HTTP client (PRINCIPLES 2).
- Offline mode reads a bundled or cached snapshot.

## Success criteria
- One fixture package returns a byte-identical verdict JSON through all of: the 4 SDKs, the CLI,
  the GHA (fails the job on a `block` verdict), and the MCP tool.
- Each SDK is published to its registry (publishing is Ofri's gate) with a README that
  goes from install to verdict in 3 lines.

## Open questions
- Codegen (openapi-generator / Kiota / Speakeasy, paid) or thin handwritten clients over a tiny
  surface (`verdict(pkg, version)`, `drift(pkg)`)? With 2 endpoints, handwritten may well be cheaper.
- Package names `ringosec` / `@ringosec/*` on PyPI, crates.io and Go modules: reserving them needs
  accounts, which is Ofri's call.
