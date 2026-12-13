# Possible jobs for Ringo (Ofri, 2026-12-13): options being explored, not decided

For proven problems (third-party code, the fix-to-advisory gap, untrusted input reaching dangerous
code), into the agentic era. Not new, unproven problems.

| Job | What it means | Measured by |
|---|---|---|
| **Find fast** | Check every new package version as it is published | median hours, publish to verdict |
| **Scan deeper** | Follow untrusted input through code and dependencies, model confirms | precision and recall on fixed ground truth |
| **Find more in OSS** | Our own research finds vulnerabilities nobody has reported | new, maintainer-confirmed findings per month |
| **Customers first** | Customers know and are protected before the public advisory | hours ahead of GHSA/NVD |
| **Assess advisories** | Read every advisory (GHSA, OSV, NVD) and score how likely it is to really hurt *this* org: is the vulnerable code reached from their code, is it exploited (CISA KEV, EPSS), is a fix available. Also score how likely an unannounced release is a quiet security fix. | share of alerts the org acts on; precision of the "quiet fix" score against advisories that later appear |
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

## Assessing advisories: what exists, and our angle
- **Exists:** EPSS (FIRST) predicts exploitation per CVE, for everyone at once. CISA KEV lists
  exploited CVEs. Snyk, Endor and Socket sell reachability.
- **Proven problem:** most advisories never touch the code that uses them, and alert fatigue makes
  teams ignore the ones that do.
- **Our possible angle:** the score is per org, not per CVE (EPSS plus whether *their* code reaches
  it), its accuracy is published, and the "quiet fix" score points at the gap before an advisory
  exists. Unmeasured.

## End to end: where Wiz and Snyk stop, and where Ringo could go further (possibility)
| Step | Wiz / Snyk | Ringo (possible) |
|---|---|---|
| Before it enters | Snyk scans on request | Verdict before install, readable by agents |
| Find | Known CVEs, scans on a schedule | Every release as it lands; quiet fixes; own research |
| Decide | Severity per CVE, plus reachability (paid) | Per-org score with published accuracy |
| Fix | Fix PRs, often one per package | Few grouped PRs, safe to merge; a failing fix splits out |
| Confirm | Rescan later | Check right after merge that the issue is closed |
| Prove | Dashboards and reports | Evidence pack for auditors, generated from the history |
| Pay | Per seat or workload, paid whether fixed or not | Possibly priced on outcome: issues closed, time to fix |

The core difference: they are paid for findings and seats; Ringo could be paid for issues closed.
We do not compete on breadth (cloud runtime, containers, IaC): one slice, end to end.
