# Possible jobs for Ringo (Ofri, 2026-12-13): options being explored, not decided

For proven problems (third-party code, the fix-to-advisory gap, untrusted input reaching dangerous
code), into the agentic era. Not new, unproven problems.

| Job | What it means | Measured by |
|---|---|---|
| **Find fast** | Check every new package version as it is published | median hours, publish to verdict |
| **Scan deeper** | Follow untrusted input through code and dependencies, model confirms | precision and recall on fixed ground truth |
| **Find more in OSS** | Our own research finds vulnerabilities nobody has reported | new, maintainer-confirmed findings per month |
| **Customers first** | Customers know and are protected before the public advisory | hours ahead of GHSA/NVD |
| **Mitigate fast** | Few grouped, safe-to-merge PRs; a failing fix splits out | hours from alert to merge |

## "Customers first" without breaking trust
Selling an unfixed vulnerability before the maintainer knows would break our trust value. So:
- **Malicious packages:** alert customers at once and report to the registry at once. There is no
  maintainer to protect.
- **Vulnerabilities we find:** maintainer first, private (coordinated disclosure). Customers get it
  the moment the fix is released, which on npm is a median 22 days before the public advisory
  (data/bench/advisory-lag.json). That gap is the "first", not an embargo leak.
- **Vulnerabilities others fix:** we read every release, so we catch silent fixes and alert
  customers before the advisory exists.
The disclosure deadline (for example 90 days) is still Ofri's call (QUEUE.md).
