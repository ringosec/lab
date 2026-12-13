# Why the gaps are still open (2026-12-13)

Every org has the same pain, so why has nobody filled these gaps? Market data from web search
(single sources marked; re-check before quoting).

## The market, 2025-26
- Agent-security M&A is hot: F5→Zenity ~$700M (Dec 2026), Cyera→Oasis ~$1B, SailPoint→Entro ~$200M,
  Vanta→Pillar ~$150M, CrowdStrike→Dreadnode ~$95M, Check Point→Lakera, SentinelOne→Prompt Security,
  Snyk→Invariant Labs. Palo Alto→Clutch ~$500M reported as talks only.
- Funded MCP startups: Runlayer (gateway; seed $11M, A $30M, B $90M single-source), Pluto Security
  ($34M A), Helmet ($9M seed). All gateway/runtime/enterprise-shaped.
- Budgets: AI is ~3% of security budgets (IANS); 30% have a dedicated agent-security budget (Team8;
  Harness says 97%, conflicting). Security is the top MCP adoption blocker, 64% (Stacklok, vendor).
- Structural: the official MCP registry does no vetting; MCP has no advisory process like npm/PyPI;
  no MCP-specific CVE program found.

## Why nobody fills our gaps
1. **Acquirers buy runtime and identity, so founders build those.** Every exit above is a gateway,
   identity, data or red-team company. Pre-install verdicts on third-party code have no exit comp yet.
2. **Published precision is a liability for sales-led companies.** A public 0.45 precision number
   loses enterprise deals; an opaque grade does not. Only a company that sells on measured trust
   gains from publishing it.
3. **Registry-wide history is a calendar cost, not an engineering cost.** It needs months of daily
   snapshots before it is worth anything, and no investor deck rewards "wait 6 months". We are bootstrapped:
   waiting costs us nothing, so this is the moat we start growing first.
4. **The data is free and per-server revenue is tiny.** Scanning 10k open servers for small
   per-query prices only works with near-zero cost per verdict; a team with sales salaries cannot.
5. **No advisory process means no feed to resell.** Socket/Snyk resell CVE-style data; MCP has none,
   so the first producer has to create the data, not repackage it.

Each reason is a cost to them and roughly free to us (open, cheap, patient, measured), which is why
these are our gaps and not missed ones. Wrong if a funded company publishes per-rule precision on
MCP servers or a registry history within 6 months; the weekly landscape tick checks for it.
