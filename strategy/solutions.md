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

## Mitigate fast, told to agents (Ofri, 2026-12-13): an idea, not proven
**Why orgs care:** with agentic SDLCs, orgs push more changes faster. Every fix PR costs a pipeline
run and some of the team's time. Ringo's promise is **the same fixes in fewer pipelines, merged
earlier, with less of the team's time**, and the evidence the merge gate needs to say yes quickly.

**Who reads it:** the org's coding agent, not an engineer. So the story is data an agent acts on,
not a report. Each alert comes with a fix plan: its lane, the exact changes, the tests that prove
it, and why it is safe to merge. It is served from a feed or our MCP server.

**Three lanes:**
| Lane | When | What Ringo tells the agent |
|---|---|---|
| **Safe, grouped** | The fix keeps behaviour: a patch or minor bump whose diff we have read, or a local guard | Put every such fix into one PR per repo, with the evidence for each. If one fails CI, split it out and merge the rest |
| **Critical, alone** | Exploitable and reached from the org's code | Open its own PR now; don't wait for the batch |
| **Breaking** | The only fixed version breaks the API | The cheapest viable path, ranked: a patched release in the same major; a guard at the call site (input check, path root, host allowlist) with no upgrade; turning the feature off in config; the upgrade with a migration plan. Each path comes with its cost and the risk left over |

**Where it fits:** the human gate stays, as at Deploy in the AI SDLC. Ringo makes it quick: one
reviewed PR instead of N, and a merge-confidence statement backed by evidence.

**Measured by:**
- CI pipelines run per issue fixed
- hours from alert to merge
- share of fix PRs merged without a human edit
- share reverted after merge, the check that our confidence is honest

**Unproven:** grouping rules, and whether orgs let an agent merge on our evidence. Needs one
design partner's revert and merge-time data.

## Which ecosystems, in what order (2026-12-13)
Order: npm first, then PyPI, then Go and Rust. Decided by data, not taste: the same advisory-lag
measurement runs per ecosystem, and the order changes if the gap says so.
| Ecosystem | Why this position | Free tool we must beat |
|---|---|---|
| npm | Largest registry and most malicious-package reports; our parsers start here | npm audit, Socket free tier |
| PyPI | The AI/agent ecosystem lives here; second most malicious packages | pip-audit |
| Go | Curated vuln DB, and govulncheck already checks reachability for free | govulncheck (strong) |
| Rust (crates) | Small, careful ecosystem; RustSec is good | cargo-audit |
The engine is built in Rust/Go either way (values); which ecosystems it scans is a separate choice.

## Advisory lag by ecosystem (2026-12-13)
Hours from a fixed version's publish to its GHSA advisory, advisories published 2026-09-14..2026-12-13,
same method per ecosystem (`data/bench/advisory-lag.json`, `data/bench/advisory-lag-ecosystems.json`).
| Ecosystem | n | p25 h | median h | p75 h | Published within 24 h of fix |
|---|---|---|---|---|---|
| npm | 100 | 291 | 535 | 1330 | 0% |
| PyPI | 96 | 248 | 708 | 2179 | 4% |
| crates.io | 74 | 350 | 1237 | 2741 | 0% |
| Go | 87 | 1090 | 1761 | 2768 | 0% |
Caveat: npm read advisories from the OSV dump, the other three from the GHSA REST API (reviewed only);
skips (no patched version, version not found) are listed in the JSON.
