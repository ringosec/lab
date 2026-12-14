#!/bin/sh
# Public workflows: no pull_request_target, no secrets in a PR-triggered workflow (fork PRs),
# no uploaded artifacts (public repos serve them to anyone).
bad=0
for f in .github/workflows/*.yml; do
  grep -qE '^ *-? *pull_request_target:' "$f" && { echo "$f: pull_request_target" >&2; bad=1; }
  grep -qE '^ *-? *pull_request:' "$f" && grep -qE 'secrets\.' "$f" && { echo "$f: secrets in a PR-triggered workflow" >&2; bad=1; }
  grep -qE 'uses: *actions/upload-artifact' "$f" && { echo "$f: uploads an artifact" >&2; bad=1; }
done
exit $bad
