# Limiting free use without it feeling like a limit (draft, 2026-12-13)

## Principle
Free users should never hit a wall while doing the thing they came for. Limits sit on what grows with a
business (private repos, team size, automation on our side), not on the core action (checking a package).
A solo developer or OSS maintainer should never meet a limit at all.

## Practices (patterns from products we learn from: Vercel, Clerk, Supabase, GitHub)
1. **Limit by business signal, not by use.** Unlimited checks of public packages forever. Limits apply
   to private repos watched, pushed alerts and fix PRs opened by our app: things only a company needs.
2. **Unlimited where it costs us nothing.** Static verdicts and the local CLI have no meter at all.
3. **Soft before hard.** At 80% of a limit the output says so once; at 100% it keeps working for the
   current run and degrades the next one (e.g. alerts arrive daily instead of in real time), never fails a build.
4. **Never break CI or an agent.** A free-tier limit never turns a green build red. Exit codes mean only
   safe / unsafe / unsure. Malware blocks are always free and always on.
5. **Show the value, not the wall.** "This month Ringo blocked 2 bad packages and found 6 upgrades;
   Team would have opened 1 grouped PR for them" beats "limit reached".
6. **Generous public and open source.** Public repos and OSS maintainers get Team features free; they are
   our distribution and our credibility.
7. **Limits are published and stable.** One page, plain numbers, changed rarely and never cut for existing
   users without notice. Surprise limits destroy trust faster than any price.
8. **Abuse limits are separate from plan limits.** Rate limits per account and IP protect our costs;
   they are high enough that a real user never sees them.

## Starting limits (to tune after measuring)
| Free | Team |
|---|---|
| Unlimited package checks, hook, Action on any repo | Same |
| Up to 3 private repos watched | Per repo |
| Alerts daily digest | Real-time |
| Fix PRs: shown as a suggestion in the PR comment | Opened and confirmed by our app |
| 30 days of history | Full history, evidence pack |
| 1 webhook (hourly batch), 1 chat channel | Many webhooks, real-time, Jira/Linear/PR connectors |

## Webhooks, events and connectors
Integrations are where a team starts relying on us, so they are the natural line between free and paid.
- **Free:** one outgoing webhook and the public event feed (new verdicts on public packages, as a static
  RSS/JSON feed anyone can poll at no cost to us). Slack/Discord notification for one channel.
- **Team:** many webhooks, signed and retried, event filters per repo and severity; connectors that act
  (Jira/Linear issues, GitHub/GitLab PRs, PagerDuty) and the API with higher limits.
- **Enterprise:** SIEM and data-lake exports (Splunk, Datadog, S3), event history replay, SCIM.
- **Cost rule:** every event is produced once by the watcher; fan-out to webhooks is a queue, metered per
  plan. A free webhook is batched hourly; real-time delivery is paid. Failing endpoints back off and are
  paused, so a broken free integration never costs us retries.
- **Agents:** the same events are exposed as a pull endpoint and an MCP/CLI adapter, so agents subscribe
  the same way people do; agent subscriptions count against the same plan limits.

## Check
Track the share of free users who ever see a limit message. Most should never see one; if over ~10%
of non-company users see one, a limit is in the wrong place.
