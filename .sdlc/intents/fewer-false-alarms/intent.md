# Intent: fewer false alarms in tool-argument verdicts

**Status:** built, Check passing (2026-12-13) · **Opened:** 2026-12-13 · **Owner:** `@ofri-peretz`

## What is wanted
The `*-in-tool` rules stop flagging the patterns that made up 10 of the 11 false positives in the
taint-verdicts result, and they keep every true positive.

## Why now
Taint verdicts shipped at strict precision 0.56 (14 tp / 25, seed 7). That is only just over the
0.5 bar, so a fresh sample could drop below it. The false positives come from four patterns
([verdicts-seed7.json](../../../data/verdicts-seed7.json)):

| Pattern | FPs | Example |
|---|---|---|
| A tool arg fills only the path, query or body of a fixed host (`fetch(BASE_URL + path)`) | 4 | open-finding-3, darkradar-mcp, census-geocode-mcp |
| A central wrapper checks path args against allowed dirs before every handler runs | 5 | @tmhs/screencast-mcp (`vi()`) |
| A regex-validated name is joined to a fixed dir (`/^[\w-]+$/` then `join(DIR, name)`) | 1 | open-finding-7 |
| An HTTP transport bound to 127.0.0.1 with a bearer token | 1 | @apireno/domshell |

Precision is the number customers judge us by (VALUES: every verdict explained, measured). Each
false alarm costs a reader's trust, and the fix also improves the open plugin (VALUES 4).

## Affected users and systems
- `eslint-plugin-mcp-sdk-security`: `no-ssrf-in-tool`, `no-path-traversal-in-tool`,
  `require-http-transport-hardening`, and their shared sanitizer helpers. These ship upstream.
- foundation: `check-precision.mjs` and a fresh verified sample.

## Constraints
- VALUES 1–3: deterministic, every finding explained, no LLM in the verdict path.
- No regression in the plugin's existing tests. Scanning never executes untrusted code.
- A sanitizer is recognised only when it really cuts the path. A guard that can be switched off
  (screencast-mcp's is off when no dirs are configured) is still credited, with the caveat noted
  in the spec.

## Success criteria
- All 14 seed-7 true positives are still reported.
- At least 8 of the 11 seed-7 false positives are gone.
- Strict precision of 0.7 or more on at least 20 independently verified findings from a fresh
  seed (11), so the fix is not tuned to one sample.

## Open questions
- Should a guard that the server operator can switch off count as a sanitizer? The default
  proposed: yes, because the rule judges the code as written, not its deployment.
