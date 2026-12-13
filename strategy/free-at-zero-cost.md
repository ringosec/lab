# Free value that costs us almost nothing (2026-12-13)

Goal (Ofri): people get real value for free, our cost does not grow with free users, and organizations
reach a point where they have to pay.

## Rule: free is pull, static, and runs on the user's machine; paid is push, per-org, and runs on ours

| Free feature | Who pays the compute | Our cost per extra free user |
|---|---|---|
| `ringosec` CLI and install hook | The user's laptop | ~0 |
| GitHub Action | The user's CI minutes | ~0 |
| Verdicts per package version | Computed once by our registry watcher, published as static files on a CDN or a public repo | ~0 (one crawl serves everyone; cost follows registry size, ~€5–20/month, not users) |
| Deeper reasoning on the user's own code | The user's own agent and model: we ship the data and the prompt, their LLM does the thinking | 0 |

What we never do for free users: run a model per user, keep a server or database per user, or push alerts.

## Where organizations have to start paying
The line falls where the work becomes per-org and runs on our side:
- Alerts pushed to them in real time (quiet fixes before the advisory), instead of checking when they run the CLI.
- The fix bot: grouped PRs opened and confirmed by our GitHub App on their private repos.
- Watching many private repos continuously, with history.
- Evidence packs for auditors, team policies, SSO.

Each of those costs us something per org, so each carries a monthly price; none of them is needed to get
value from the free tier, so free users never feel cheated.

## Check
Track fixed monthly cost and free users each month. If cost per 1,000 free users ever rises above ~$1,
something per-user has leaked into the free tier; find it and move it to the user's side or to paid.

## Enterprise tier and knowing our users (Ofri, 2026-12-13)
- **Enterprise tier:** SSO and every other feature that costs us more to run (audit logs, long history,
  private deployments, support terms) lives there and is priced above its cost. Nothing that costs us
  per user is ever free.
- **Who our users are:** signup (only needed for paid features and higher limits) asks a short series of
  questions: role, team size, ecosystems, what they want to protect, whether agents write their code.
  The free CLI never asks and never phones home; the questions come at the point someone wants more.
- **Cost guard:** hard limits per free account and per IP on anything served from our side, so a spike
  in free use can't produce a bill. The static verdict files have no per-request cost to guard.
