# Intent — an API platform with per-PR environments and one API standard

**Status:** review · **Opened:** 2026-12-16 · **Owner:** `@ofri-peretz`

## What is wanted
The Ringo Security web platform (the dashboard built on the interlace/ui registry) needs an
authenticated API behind it: repos, scan results, webhook endpoints, API keys. Three things are
wanted before the first endpoint is written:

1. **Dynamic environments.** NestJS backends run as serverless functions. Every PR gets its own
   preview API and its own database branch; `main` runs on staging; production is promoted from
   staging. Each environment sees only its own variables and secrets.
2. **CI that touches data sources safely.** GitHub Actions runs migrations, contract tests against
   previews and promotion to production, authenticating by OIDC instead of stored keys wherever
   the provider supports it, with environment-scoped secrets, a required reviewer on production,
   and least-privilege `permissions:`.
3. **One API standard, written down and enforced.** The API should feel like WorkOS and Clerk:
   OpenAPI 3.1 spec-first, resource-oriented REST, prefixed IDs, cursor pagination, one error
   envelope, idempotency keys, dated versions, signed webhooks, rate-limit headers, scoped keys,
   request IDs. A Spectral ruleset fails CI on any drift, and oasdiff fails any breaking change.

## Why now
Nothing has been built yet. Picking the host, the environment model and the API conventions now
costs a document; changing them after customers integrate costs a migration and a version.

## Affected users and systems
- Customers' developers who call the API or receive its webhooks.
- The web platform, the API's first caller.
- `ringosec/*` repos: a new API repo copies the workflow templates in [`workflows/`](./workflows).
- Not affected: the public verdict API in [`../channels/spec.md`](../channels/spec.md), which stays
  static JSON on a CDN. This intent covers only the authenticated platform API.

## Constraints
- Stack (Ofri, 2026-12-16): NestJS in one Turborepo monorepo in the ringosec org, split into more
  monorepos only when it grows too big.
- Budget: the whole company runs on ~$500–600/month (`foundation/strategy`). The API's share at
  launch should be under $50/month.
- PRINCIPLES.md: packages, not services; zero external dependencies in what ships to customers;
  "measured or it is a slogan".
- `foundation/strategy/github-safe.md`: no workflow reads a personal access token; public repos
  pass `check-public-ci.sh` (no secrets in PR-triggered workflows, no `pull_request_target`).
- Creating cloud accounts, buying plans and adding real secrets are Ofri's decisions. They are
  logged in `~/repos/.decisions/QUEUE.md`, not done here.

## Success criteria
- `spec.md` names one hosting choice with its costs and limits cited, and one rejected alternative
  or more with the reason.
- The workflow templates hold no long-lived cloud key, pass zizmor and `check-public-ci.sh`, and
  give no PR workflow a deploy or database secret.
- Every rule in the API standard cites the WorkOS or Clerk doc it follows, or says that neither
  documents it and names what we follow instead.
- `node .sdlc/intents/api-platform/check.mjs` exits 0: the sample spec passes the ruleset with no
  errors, and every `ringo-*` rule fails the bad fixture.

## Open questions
- Vercel or Cloudflare Workers? Ringo already runs on Workers, and the strategy notes that Vercel
  Hobby is for non-commercial use, so Vercel means Pro ($20/month). `spec.md` recommends Vercel Pro
  for NestJS; Ofri decides.
- Does the API live at `api.ringosec.com` (a DNS change) or under the dashboard's domain?
