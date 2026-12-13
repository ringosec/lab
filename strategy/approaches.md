# Approaches to cybersecurity, and where Ringo focuses (2026-12-13)

Ofri's seven approaches (1–7), plus five more (8–12). Each is scored against what we are:
fast, open, cheap to run (30–40% under competitors at ≥80% margin), data not services,
measured precision, no humans in the delivery loop.

| # | Approach | Who wins it today | Needs people per customer? | Fits us | Ringo |
|---|---|---|---|---|---|
| 1 | **Prevent and find first** (SAST, linting, pre-install checks) | Snyk, Semgrep, Socket, free MCP scanners | No | **High**: our plugins and verdicts are exactly this | **Core** |
| 2 | React once it happened (incident response, forensics) | CrowdStrike, Mandiant, MDR firms | Yes, on-call humans | Low | Out |
| 3 | Scan known exploits, report and audit (SCA, CVE feeds, vulnerability management) | Snyk, Endor, Wiz, Tenable | No | Medium: crowded; our angle is MCP servers, where no CVE feed exists yet | **Data layer**: our verdicts become the feed |
| 4 | **Time between knowing and fixing** (drift, exposure window, alerting, auto-fix PRs) | Dependabot, Renovate, Wiz | No | **High**: our drift history and fast rules shrink this window | **Core** |
| 5 | Pen-testing and compliance (SOC 2, ISO, EU AI Act) | Pentest firms, Vanta, Drata | Pen-tests yes; evidence no | Evidence: medium. Pen-test services: low | **Later**: auto-generated evidence packs only |
| 6 | Identity and user management (IAM, SSO, access reviews) | Okta, Microsoft, WorkOS | No, but platform-sized | Low | Out |
| 7 | Niche or scale-securely tools (secure-by-default building blocks) | Many small vendors | No | Medium: ofri-peretz/eslint is this, but it is a separate project, as the free channel | **Channel** |
| 8 | Supply chain and third-party risk (packages, vendors, now agents' tools) | Socket, Snyk, SecurityScorecard | No | **High**: an MCP server is a third-party supplier your agent trusts | **Core** (framing of 1 + 4) |
| 9 | Runtime protection (gateways, WAF, agent firewalls) | Cloudflare, Lakera, Prompt Security, Sun-type players | No, but infra-heavy | Low: always-on servers break our cost model | Out |
| 10 | Cloud and posture management (CSPM, CNAPP) | Wiz, Palo Alto, Orca | No | Low: platform war | Out |
| 11 | Threat intelligence (who attacks, with what) | Recorded Future, VulnCheck | Analysts | Medium only as a by-product: our drift history is intel on the MCP ecosystem | Later, as data |
| 12 | People: awareness, training, bug bounty and disclosure platforms | KnowBe4, HackerOne | Yes | Low | Out (we follow disclosure, we don't sell it) |

## Focus

**1 + 4 + 8, as one product: "is this agent tool safe to trust, and tell me the moment that changes."**
Prevent (1) before install and in CI, shrink the window (4) with drift alerts, framed as
third-party risk for agents (8). Approach 7 is the free channel into it; 3 and 11 are what the
data becomes once it exists; 5 is the paid evidence pack later.

**Out, on purpose:** 2, 6, 9, 10 and 12. Each needs people per customer, always-on infrastructure
or a platform war, and none fits a 30–40% lower price at 80% margin.

**First evidence for 1 (a81146a):** on the same 12 packages our strict precision is 0.56; the free
static scanners score 0.01–0.07, and none found a real defect we missed.

**Revisit as models improve:** approaches marked Out for needing people (2 incident response,
5 pen-testing, 12 disclosure) may become people-free once agents can do the work, with our
deterministic checks verifying it. Re-score them each landscape tick.
