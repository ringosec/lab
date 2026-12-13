# Open-core companies whose model broke, and what Ringo takes from them (2026-12-13)

## Cases
| Company | How it earned | What broke it | Outcome |
|---|---|---|---|
| Tailwind Labs | Free framework; paid kits (Tailwind Plus, book), sold from the docs | AI answers questions and writes UI, so docs traffic fell ~40% since early 2023 and kits lost value | Revenue down ~80% (~$30k/day to ~$6k/day); 3 of 4 engineers laid off Jan 2026. Sponsorships (~$700k/yr) were the one thing that worked |
| shadcn/ui | Never sold anything; copy-paste components | Nothing broke: it was free from day one and became the default AI tools generate | Its author joined Vercel, which earns through v0 and hosting. Free code helped Vercel's paid product, and pulled buyers away from paid kits like Tailwind's |
| Stack Overflow | Ads, jobs, Teams, all needing visits | Developers ask models instead; posts down >64% year on year by Apr 2025 | Shifted to data licensing and Teams |
| Elastic | Open engine + hosted service | AWS hosted the open engine (OpenSearch fork, 2021) | Relicensed (SSPL), then AGPL again in 2024 once its own cloud had won |
| Redis | Same | Cloud providers hosted it | 2024 relicense; outside contributors left to the Valkey fork; AGPL again in 2025 |
| HashiCorp | Same | Same | 2023 BSL relicense; users forked OpenTofu; company sold to IBM |

Sources: Wathan's GitHub comment and podcast (Jan 2026), Business Insider and DevClass (Jan 2026),
arXiv 2601.15494 "Vibe Coding Kills Open Source", The New Stack (2024, 2025), Redis and Elastic blogs.

## Two ways open-core broke
1. **The paid layer could be generated.** If an LLM can produce what you sell (templates,
   components, answers, docs), price goes to zero. Tailwind, Stack Overflow.
2. **The paid layer could be hosted by someone bigger.** If the value is running your open code,
   a cloud runs it cheaper. Elastic, Redis, HashiCorp. Relicensing afterwards costs community trust.

**And one way that did not break:** the money came from who was *funding the default*, not from
users' visits. Tailwind's sponsors, and Vercel funding shadcn.

## Rules for Ringo
1. **Never sell what a model can generate.** No rule packs, templates or reports as products. We sell
   what a model cannot produce alone: history recorded over time, verdicts measured against ground
   truth, and signed evidence of when we knew.
2. **Never earn through visits.** Docs, site and CLI output carry no upsell. If agents call us and no
   human ever sees our page, revenue must still hold. Revenue comes from usage (bulk verdicts,
   webhooks, history access), billed per call or per seat by the system, not found on a page.
3. **Be the default agents pick.** Free, open and cheap to call, so tools use us by default (shadcn's
   path). Then the parties who depend on that default (registries, platforms, agent vendors) are the
   ones who pay or sponsor (Tailwind's path that worked).
4. **Choose the license before there is anything to take.** Open CLI and rules; the service and data
   layer under a delayed-open license from day one. Never a relicense later (Redis lesson).
5. **Keep the moat in time, not in code.** Code can be forked in a day; years of per-version history
   and a public precision record cannot be.

## Timeless need (Ofri, 2026-12-13)
We aim for a need that holds whether people or agents use us three years from now. Whoever installs
code from strangers, a person or an agent, still needs to know whether it is safe before it runs.
A product must make money when its only caller is an agent.

Test for every feature: **would it still earn if no human ever opened our site?** If not, it is
Tailwind's model and we drop it.
