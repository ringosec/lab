# Intent — the scanner as a GitHub Action

**Status:** shipped (ringosec/scan v1.0.0, 2026-12-17) · **Opened:** 2026-12-16 · **Owner:** `@ofri-peretz`

## What is wanted
`uses: ringosec/scan@v1` in any repo's workflow runs the ringosec scanner on that repo's code and
dependencies. Each finding, with its rule, file:line and the taint path that proves it, shows up as
check-run annotations, and the summary as SARIF in code scanning. It runs on the user's runner,
with their `GITHUB_TOKEN`, and only on their repo.

## Why now
Ofri wants a production-ready OSS scanner and a GitHub account that is never at risk again
([github-safe.md](https://github.com/ringosec/foundation/blob/main/strategy/github-safe.md)).
An Action that users install moves both compute and API identity to them: we make zero calls for
their scans, and it costs us nothing (VALUES: $500–600 a month, free CI on public repos).

## Affected users and systems
- New public repo `ringosec/scan` (action.yml and a prebuilt engine binary; no install step).
- The engine from `lab/cli`, with the taint verdicts from [taint-verdicts](../taint-verdicts/intent.md).
- The Ringo Security GitHub App (read contents, write checks) is optional, for orgs that want
  checks without editing workflows.

## Constraints
- Never opens PRs, issues or comments. Writes only the check run and SARIF on the repo it runs in.
- Makes no network calls except to download the pinned engine release. Code never leaves the runner.
- Deterministic: the same commit gives the same findings. No LLM in the verdict path.
- Runs in at most 2 minutes on a 50k-line repo on a standard runner.
- Licensed FSL-1.1-ALv2, like the rest of ringosec's code.

## Success criteria
- Dogfood: runs green on `ringosec/lab` and `ringosec/ringosec` and shows open-finding-9's shape on
  a fixture repo.
- `actionlint` passes, and the Action's own CI runs it against a fixture with one known true
  positive and one known false-positive trap. Exactly one annotation results.
- Listed on GitHub Marketplace under ringosec.

## Open questions
- Ship the engine as a Node bundle first (fast to ship) or wait for the Rust/oxc engine? Default:
  Node bundle now; swap the binary behind the same `action.yml` later.
