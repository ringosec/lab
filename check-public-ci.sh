#!/bin/sh
# Public workflows: no pull_request_target, no secrets in a PR-triggered workflow (fork PRs),
# no uploaded artifacts (public repos serve them to anyone), and nothing that bills us:
# standard runners only (larger runners bill even on public repos), no paid model API keys.
bad=0
# The value of "on:" without comments, in block, list or inline form; the whole file if there is no such line.
triggers() {
  sed -E 's/(^|[[:space:]])#.*//' "$1" | awk '
    { all = all $0 "\n" }
    /^[^[:space:]-]/ && !/^[]}]/ { on = /^["\047]?on["\047]?[[:space:]]*:/; found = found || on }
    on { value = value $0 "\n" }
    END { printf "%s", found ? value : all }'
}
# Any use of the secrets context, or "secrets: inherit". An expression counts even after a "#", because GitHub fills
# it in there too when the line is part of a script; other comments don't count. GitHub ignores upper and lower case.
passes_secrets() {
  grep -qiE '\$\{\{([^}]|\}[^}])*secrets([^a-z0-9_-]|$)' "$1" ||
    sed -E 's/(^|[[:space:]])#.*//' "$1" |
      grep -qiE "secrets[[:space:]]*(\.|\[)|secrets[\"']?[[:space:]]*:[[:space:]]*[\"']?inherit"
}
for f in .github/workflows/*.yml .github/workflows/*.yaml; do
  [ -e "$f" ] || continue
  triggers "$f" | grep -qw 'pull_request_target' && { echo "$f: pull_request_target" >&2; bad=1; }
  triggers "$f" | grep -qw 'pull_request' && passes_secrets "$f" && { echo "$f: secrets in a PR-triggered workflow" >&2; bad=1; }
  grep -qE 'uses: *actions/upload-artifact' "$f" && { echo "$f: uploads an artifact" >&2; bad=1; }
  grep -E '^ *runs-on:' "$f" | grep -qvE 'runs-on: *(ubuntu|windows|macos)-(latest|[0-9.]+)( |$)' && { echo "$f: non-standard runner (billed)" >&2; bad=1; }
  grep -qiE "secrets[[:space:]]*(\.|\[[[:space:]]*[\"'])[[:space:]]*(ANTHROPIC|OPENAI|GEMINI|GOOGLE_AI|MISTRAL|COHERE|GROQ|TOGETHER)" "$f" && { echo "$f: paid model API key" >&2; bad=1; }
done
exit $bad
