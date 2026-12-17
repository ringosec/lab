# Intent: sign-in with WorkOS

**Status:** review · **Opened:** 2026-12-17 · **Owner:** `@ofri-peretz`

## What is wanted
A person can prove they administer a GitHub organization before they buy, change or read that
organization's paid data. Nothing that is free today asks anyone to sign in.

Who signs in, and where:

| Surface | Who | Signs in? |
|---|---|---|
| ringosec.com pages, public verdicts, the free Action on public repos | Anyone | No |
| `ringosec/scan` on a private repo (the Team entitlement) | The repo's workflow | No: it already asks `/api/entitlement?org=` by GitHub org, as today |
| Buying the Team plan (`/api/checkout`) | A GitHub org admin | Yes: GitHub sign-in through WorkOS AuthKit, and the checkout org must be one they administer |
| Managing billing | The org's billing contact | No change: Stripe's Customer Portal login, which Stripe owns |
| The Ringo Security GitHub App | Whoever installs it | No: GitHub's own install flow. WorkOS never touches it |
| MCP connectors (Claude, Codex, VS Code), later | The customer's agent, for an org's private data | Yes: AuthKit as the OAuth server for our MCP server. Public verdicts stay open |
| Staff tools, later | Ringo staff | Yes, as [api-platform](../api-platform/spec.md) R20 and R21 describe |

One WorkOS organization per paying GitHub org, with `external_id` set to the GitHub org login.
That login is the one key shared by WorkOS, Stripe (`metadata.github_org`) and the Action.

## Why now
`/api/checkout` takes any org name today. Anyone can start a subscription for an org they do not
run, and the success page then says that org is subscribed. Sign-in also comes before the two
things already planned behind it: private data in the MCP connectors
([channels](../channels/intent.md)), and staff access and audit logs ([api-platform](../api-platform/spec.md)).
`ringosec/TESTING.md` lists WorkOS as "planned, not built", and no third party ships without a check.

## Affected users and systems
- `ringosec/worker.mjs`: two auth routes, plus a session check on `/api/checkout`.
- WorkOS: a staging and a production environment, AuthKit with GitHub as the only production sign-in method.
- GitHub: an OAuth App owned by the `ringosec` org, so the consent screen says Ringo Security.
- Stripe: unchanged. The subscription also records the WorkOS organization id.
- `ringosec/test/fixtures.json` and a new `npm run check:signin`.

## Constraints
- No database and no new hosted state. The session is an AuthKit-sealed cookie. WorkOS holds
  users and memberships, and Stripe stays the billing record.
- No email address of ours anywhere. Production signs in with GitHub only, so we send no mail.
  Test users use the reserved `example.com` domain.
- Plain `fetch` plus WebCrypto in the Worker, the same way it already calls Stripe. No SDK
  dependency unless the spec shows plain `fetch` falls short.
- Staging and production differ only in their keys. The check refuses a production key.

## Success criteria
- `npm run check:signin` passes against WorkOS staging, from a laptop or from CI, and fails on a broken session or org rule.
- A signed-out POST to `/api/checkout` gets 401. A signed-in user who is not an admin of the
  requested org gets 403. Neither request reaches Stripe.
- `check:live` shows `/api/auth/signin` redirecting to AuthKit with GitHub as the provider.

## Open questions
- Who counts as allowed to buy? Default: GitHub org admin (`role: admin` on `GET /user/memberships/orgs/{org}`), not any member.
- Should personal accounts (user, not org) be able to buy? Default: yes, when the signed-in GitHub login equals the requested name.
