#!/bin/sh
# Public workflows: no pull_request_target, no secrets in a PR-triggered workflow (fork PRs),
# no uploaded artifacts (public repos serve them to anyone), and nothing that bills us:
# standard runners only (larger runners bill even on public repos), no paid model API keys.
bad=0
for f in .github/workflows/*.yml; do
  grep -qE '^ *-? *pull_request_target:' "$f" && { echo "$f: pull_request_target" >&2; bad=1; }
  grep -qE '^ *-? *pull_request:' "$f" && grep -qE 'secrets\.' "$f" && { echo "$f: secrets in a PR-triggered workflow" >&2; bad=1; }
  grep -qE 'uses: *actions/upload-artifact' "$f" && { echo "$f: uploads an artifact" >&2; bad=1; }
  grep -E '^ *runs-on:' "$f" | grep -qvE 'runs-on: *(ubuntu|windows|macos)-(latest|[0-9.]+)( |$)' && { echo "$f: non-standard runner (billed)" >&2; bad=1; }
  grep -qE 'secrets\.(ANTHROPIC|OPENAI|GEMINI|GOOGLE_AI|MISTRAL|COHERE|GROQ|TOGETHER)[A-Z_]*' "$f" && { echo "$f: paid model API key" >&2; bad=1; }
done
exit $bad
