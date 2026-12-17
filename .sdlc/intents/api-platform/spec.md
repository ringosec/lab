# Design — an API platform with per-PR environments and one API standard

Intent: [`intent.md`](./intent.md). **Status:** draft. Researched 2026-12-16; every price and limit
below links the page it was read from that day.

## Recommendation in one paragraph
Run the NestJS API on **Vercel Pro** (one seat, $20/month including $20 of usage) with **Neon**
Postgres. Vercel's Git integration builds a preview per PR, and the Neon integration gives each
preview its own database branch, so no PR workflow ever holds a secret. `main` deploys to a
`staging` custom environment; production is a manual promote behind a required reviewer. The API
follows the standard in R1–R14, and `spectral.yaml` enforces R1–R10 in CI. Expected launch cost:
$20/month for Vercel plus $0 for Neon Free. Neon Launch is pay-as-you-go, under ~$20/month for one
small always-on database.

## Requirements

[`standards-matrix.md`](./standards-matrix.md) maps every WorkOS and Clerk convention to the rule below that holds it.

### API standard (enforced by [`spectral.yaml`](./spectral.yaml))
Rule names in brackets. "Neither documents it" means we read both providers' docs and found no
rule, so we name what we follow instead.

- **R1 — OpenAPI 3.1, spec-first.** `openapi.yaml` is written before the handler and is the
  source of truth; the NestJS code is checked against it, not generated from it.
  `[ringo-openapi-3-1]` · Clerk publishes its Backend API as dated OpenAPI files
  ([clerk/openapi-specs](https://github.com/clerk/openapi-specs)).
- **R2 — Resource-oriented REST.** Paths are `/v1/<plural_snake_case>/{id}`, operationIds are
  camelCase, and JSON fields are snake_case. `[ringo-path-shape, ringo-operation-id-camel,
  ringo-snake-case-fields]` · WorkOS uses snake_case fields and REST resources
  ([User object](https://workos.com/docs/reference/authkit/user)).
- **R3 — Prefixed IDs, `object`, ISO timestamps.** Every resource has
  `id: "<type>_<ULID>"` (e.g. `repo_01JF…`) and `object: "<type>"`, and every `*_at` is an RFC 3339
  `date-time`. `[ringo-id-prefix, ringo-object-field, ringo-timestamps-iso]` · WorkOS IDs are a
  prefix plus a 26-character ULID, e.g. `user_01E4ZCR3C56J083X43JQXF3JK5`, with `object` and ISO 8601
  times ([User object](https://workos.com/docs/reference/authkit/user)). Clerk prefixes too
  (`user_2V7J…`) and returns `object: "user"`
  ([Backend API overview](https://clerk.com/docs/reference/backend/overview.md)).
- **R4 — Cursor pagination.** List endpoints take `before`, `after`, `limit` (1–100, default 10)
  and `order`, and return `{object: "list", data, list_metadata: {before, after}}`.
  `[ringo-list-params, ringo-list-envelope]` · Exactly WorkOS's
  ([Pagination](https://workos.com/docs/reference/pagination)). Clerk uses `limit`/`offset` and
  `totalCount` ([paginated response](https://clerk.com/docs/reference/backend/types/paginated-resource-response));
  we take WorkOS's cursor form because offsets skip or repeat rows when data changes between pages.
- **R5 — One error envelope.** Every 4xx/5xx body is
  `{code, message, errors?: [{field, code, message}]}`, declared once in `components/responses`.
  `[ringo-error-ref, ringo-error-envelope]` · Clerk returns
  `{errors: [{message, long_message, code, meta}]}`
  ([Backend API errors](https://clerk.com/docs/guides/development/errors/backend-api.md)). WorkOS
  documents the status codes (400/401/403/404/422/429/5xx) but not the body
  ([Errors](https://workos.com/docs/reference/errors)). We keep a machine `code`, a human `message`,
  and per-field `errors[]` for 422.
- **R6 — Idempotency keys.** Every POST accepts `Idempotency-Key`. A repeat with the same key and
  body within 24 hours replays the first response; the same key with a different body is 409.
  `[ringo-idempotency-key]` · Neither documents it: WorkOS's
  [Create Organization](https://workos.com/docs/reference/organization/create) lists no such header.
  We follow [Stripe](https://docs.stripe.com/api/idempotent_requests).
- **R7 — Dated versions.** Every request may send `Ringo-Version: YYYY-MM-DD`; without it, the
  version pinned to the key is used. `/v1` changes only for a rewrite. `[ringo-version-header]` ·
  Clerk: `Clerk-API-Version` header (or query), dated versions, previous SDK major kept for a year
  ([Versioning](https://clerk.com/docs/guides/development/upgrading/versioning)). WorkOS documents
  no API versioning.
- **R8 — Signed webhooks.** Events are named `<resource>.<past_verb>` (`verdict.created`) and
  signed per [Standard Webhooks](https://www.standardwebhooks.com/): `webhook-id`,
  `webhook-timestamp`, `webhook-signature: v1,<base64 HMAC-SHA256 of id.timestamp.body>`, a
  `whsec_` secret, and a 5-minute replay window. The `webhook-id` stays the same across retries so
  receivers can dedupe. `[ringo-webhook-event-name, ringo-webhook-signed]` · Clerk sends webhooks
  through Svix, which implements Standard Webhooks; `svix-id` is stable across retries
  ([Webhooks](https://clerk.com/docs/guides/development/webhooks/overview)). WorkOS signs
  `timestamp.body` with HMAC-SHA256 in `WorkOS-Signature: t=…,v1=…`, and its SDKs reject stale
  timestamps ([Webhooks](https://workos.com/docs/events/data-syncing/webhooks)).
- **R9 — Rate limits and request IDs.** Every operation declares 429 with `Retry-After`, and every
  2xx carries `X-Request-Id: req_…` plus `RateLimit-Limit`, `RateLimit-Remaining`,
  `RateLimit-Reset`. `[ringo-rate-limited, ringo-success-headers]` · WorkOS: 6,000 requests per
  60 s per key, `Retry-After` on 429, no limit headers
  ([Rate limits](https://workos.com/docs/reference/rate-limits)). Clerk: 2,000 per 10 s in
  production, 100 in development, `Retry-After` on 429
  ([System limits](https://clerk.com/docs/guides/how-clerk-works/system-limits)). Neither documents
  remaining-quota headers or a request-ID header; we add the IETF `RateLimit-*` fields so clients
  can slow down before they hit 429.
- **R10 — Scoped secret keys.** Auth is `Authorization: Bearer sk_test_…|sk_live_…`. Each operation
  declares the scope it needs in `x-ringo-scopes` (`repos:read`, `webhook_endpoints:write`), and a
  key is issued with a scope list. `[ringo-bearer-auth, ringo-scopes]` · Clerk: `sk_test_` and
  `sk_live_` keys per development/production instance
  ([environment variables](https://clerk.com/docs/guides/development/clerk-environment-variables.md)),
  plus machine API keys ([machine auth](https://clerk.com/docs/guides/development/machine-auth/overview)).
  WorkOS: `sk_` keys per Staging/Production environment, without scopes
  ([API keys](https://workos.com/docs/reference/api-keys)). Scopes are ours: a CI key that only
  reads verdicts should not be able to delete webhook endpoints.

### Contract, docs and SDKs
- **R11 — Generated, not hand-kept.** Reference docs render statically from `openapi.yaml` at
  build time. The TypeScript client is types generated from `openapi.yaml` over plain `fetch`, with
  zero runtime dependencies (the same shape as the channels SDKs). Other languages are generated
  only when a customer asks. · WorkOS ships nine SDKs
  ([client libraries](https://workos.com/docs/reference/client-libraries.md)); Clerk generates its
  backend SDKs from the OpenAPI specs above.
- **R12 — No breaking change without a new version.** oasdiff compares each PR's `openapi.yaml`
  with the base branch and fails on `ERR`
  ([oasdiff-action](https://github.com/oasdiff/oasdiff-action)). Schemathesis runs the spec against
  every preview deployment ([CI guide](https://schemathesis.readthedocs.io/en/stable/guides/cicd/)).

### Environments and CI
- **R13 — Four environments, per app, each with its own data and secrets.**

  | Environment | Deploys on | Database | Secrets live in |
  |---|---|---|---|
  | Local | `npm run dev` | Docker Postgres | `.env.local` (git-ignored) |
  | Preview | every PR (Vercel Git integration) | a Neon branch per preview (Neon integration) | Vercel *Preview* variables; the integration injects `DATABASE_URL` |
  | Staging | push to `main` | Neon `staging` branch | Vercel custom environment `staging` + GitHub environment `staging` |
  | Production | manual promote | Neon `main` branch | Vercel *Production* + GitHub environment `production` (required reviewer) |

  Vercel scopes variables to Production, Preview, a custom environment or Development, lets one
  branch override a Preview value, and makes "Secret" variables write-only
  ([Environment variables](https://vercel.com/docs/environment-variables)). The Neon Marketplace
  integration creates a branch per preview deployment
  ([Neon on Vercel](https://vercel.com/marketplace/neon)).
- **R14 — CI holds no long-lived cloud key, and no PR workflow holds any secret.**
  [`workflows/`](./workflows) holds the templates for the API repo:
  - [`pr.yml`](./workflows/pr.yml) (`pull_request`, forks included): migrations against a throwaway
    Postgres service container, tests, Spectral, oasdiff. `permissions: contents: read`; no secrets.
  - [`contract.yml`](./workflows/contract.yml) (`deployment_status` from Vercel): Schemathesis against
    the preview URL. Secrets: the preview's bypass token and a `sk_test_` key, kept in the `preview`
    GitHub environment.
  - [`deploy.yml`](./workflows/deploy.yml): on push to `main`, migrate staging and
    `vercel deploy --target=staging`; on `workflow_dispatch`, behind the `production` environment's
    required reviewer (the AI-SDLC Deploy gate), migrate production and `vercel promote`. Vercel
    auth is GitHub OIDC through `vercel/authenticate-cli-action` and a Vercel OIDC policy
    ([CLI OIDC](https://vercel.com/docs/cli/oidc)), so there is no `VERCEL_TOKEN`
    ([GitHub OIDC](https://docs.github.com/en/actions/deployment/security-hardening-your-deployments/about-security-hardening-with-openid-connect)).
    The only stored secret is each environment's `DATABASE_URL`, because Neon has no OIDC login.
  - Every template pins actions to a full SHA, sets `persist-credentials: false`, grants
    `id-token: write` only to the deploy jobs, and passes zizmor
    ([GitHub secure use](https://docs.github.com/en/actions/reference/security/secure-use)).
  - Migrations are expand-then-contract: a release only adds; removals ship one release later, so
    promoting an older deployment never meets a schema it cannot read.

### Monorepo (Ofri, 2026-12-16)
Ofri's words: "NestJS will be our default tech stack inside a turborepo monorepo," and "we can start
with a single monorepo, if it will become bigger we will split it."

- **R15 — One Turborepo monorepo in the ringosec org, cut so it can split later.**
  ```
  apps/<name>-api/        one NestJS app each = one Vercel project = one function
  apps/web/               the dashboard
  packages/api-spec/      openapi.yaml + spectral.yaml + check.mjs (this folder, moved)
  packages/api-sdk/       generated types + fetch client, zero runtime deps (R11)
  packages/api-core/      error envelope (R5), prefixed ULID ids (R3), pagination (R4), signing (R8)
  ```
  Apps import only `packages/*`, never another app, so each app can move to its own repo with its
  packages; a lint rule fails any `apps/* → apps/*` import. `api-spec`, `api-sdk` and `api-core` are
  versioned like published packages from day one (own `package.json`, no relative paths into the
  tree), so a split is a publish, not a rewrite.
- **R16 — Deploy only what changed.** Each Vercel project sets its Ignored Build Step to
  `npx turbo-ignore`, so a PR that touches only `apps/web` builds no API preview
  ([turbo-ignore](https://turborepo.com/docs/reference/turbo-ignore),
  [Turborepo on Vercel](https://vercel.com/docs/monorepos/turborepo)). CI runs
  `turbo run lint test build --affected`, and `deploy.yml` loops over affected apps.
- **R17 — Turbo remote cache in GHA.** CI reads Vercel Remote Cache with `TURBO_TEAM` and
  `TURBO_TOKEN` ([remote caching](https://turborepo.com/docs/core-concepts/remote-caching)). The
  token is a read/write cache credential, not a deploy one, but it is still a secret: PR workflows
  from forks run without it (cache misses, never a failure), and same-repo PRs get a read-only
  token if Vercel offers one at adoption.
- **R18 — Secrets at the scope where they are shared.** Secrets used by every repo (`TURBO_TOKEN`,
  the Vercel team id) are org secrets restricted to the repos that need them; per-app values
  (`DATABASE_URL` per environment) live in that repo's GitHub environments. While there is one
  repo, both sit at repo level; they move to org level at the first split.
- **R19 — Each NestJS app is one function, bootstrapped once per instance.** Vercel's NestJS
  support builds one function from `src/main.ts`
  ([NestJS on Vercel](https://vercel.com/docs/frameworks/backend/nestjs)). The handler keeps the
  created Nest app in module scope and reuses it, so only a cold instance pays `NestFactory.create`;
  Fluid compute serves many requests per instance, which makes cold starts rarer than one per
  request. Cold-start cost is cut by bundling the app into one file and importing heavy modules
  lazily ([NestJS serverless FAQ](https://docs.nestjs.com/faq/serverless)). Measure before tuning:
  `packages/api-core` logs bootstrap time once per instance, and the target is a cold
  `GET /v1/repos` under 1 s at p95 on staging.
- **R20 — Staff reach customer data only through WorkOS impersonation.** Ringo uses WorkOS for
  identity. Staff never use a customer's API key; they impersonate from the WorkOS dashboard, which
  requires a reason, lasts 60 minutes and puts an `act` claim in the access token
  ([impersonation](https://workos.com/docs/authkit/impersonation)). The API reads `act`, rejects
  writes to keys, webhook secrets and billing from an impersonated session, and audits every
  request made under one (R22).
- **R21 — The back office is a separate app, never part of the public API.** Staff tools live in
  `apps/admin`, sign in through WorkOS with required MFA, and map staff to WorkOS dashboard roles,
  Support Viewer by default ([roles](https://workos.com/docs/dashboard/members-and-roles)). No
  `/admin`, `/internal` or `/staff` path appears in `openapi.yaml`.
- **R22 — Audit logs go to WorkOS Audit Logs.** Every write by API key, dashboard user, staff or
  impersonated session is one event: `action` (`resource.past_verb`, the webhook names), `actor`
  `{type, id}`, `targets[]`, `context`, `occurred_at`
  ([audit logs](https://workos.com/docs/audit-logs)). Customers export or stream them through the
  Admin Portal.
- **R23 — Customer IT admins use the WorkOS Admin Portal.** SSO, directory sync, domain
  verification and log streams are Admin Portal intents; the link is minted by a Ringo endpoint
  that requires the organization admin role, and expires after 5 minutes
  ([admin portal](https://workos.com/docs/admin-portal)).
- **R24 — WorkOS applications are per Ringo surface; Ringo API keys are Ringo's own.** One WorkOS
  application each for the dashboard and the back office
  ([applications](https://workos.com/docs/authkit/applications)). Customer API keys (R10) are issued
  by Ringo: many per organization, named, shown once, revocable, with `last_used_at`. Per-endpoint
  limits stricter than the per-key default are written on the operation as
  `x-ringo-rate-limit: "<n>/<seconds>s per key|ip|organization"`, as WorkOS lists its own
  ([rate limits](https://workos.com/docs/reference/rate-limits)). No OAuth client credentials until a
  customer needs them.


Workload assumed at launch: 1M requests/month, 50 ms CPU and ~300 ms wall time each, 1 GB memory.

| | Vercel Pro (Fluid compute) | AWS Lambda + API Gateway (SST) | Cloudflare Workers Paid |
|---|---|---|---|
| Base | $20/seat/month incl. $20 usage ([pricing](https://vercel.com/pricing)) | $0 | $5/month minimum ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)) |
| Launch workload | ≈ $3.30 of usage (CPU $0.128/h, memory $0.0106/GB-h, $0.60/M invocations, [rates](https://vercel.com/docs/functions/usage-and-pricing)), covered by the credit → **$20** | free tier covers 1M requests and 400k GB-s ([Lambda](https://aws.amazon.com/lambda/pricing/)); HTTP API $1/M ([API Gateway](https://aws.amazon.com/api-gateway/pricing/)) → **≈ $1** | 10M requests and 30M CPU-ms included; 20M extra CPU-ms ≈ $0.40 → **≈ $5.40** |
| NestJS | zero-config: detects `src/main.ts`, builds one function ([NestJS on Vercel](https://vercel.com/docs/frameworks/backend/nestjs)) | works with a bundling step to cut cold starts ([NestJS serverless](https://docs.nestjs.com/faq/serverless)) | unproven: no `app.listen()`, needs a fetch adapter ([Node.js on Workers](https://developers.cloudflare.com/workers/runtime-apis/nodejs/)) |
| Per-PR preview | built in, with branch-scoped variables | `sst deploy --stage pr-N` from CI, which needs AWS credentials in CI | built in (preview URLs); the database branch is ours to wire |
| Max duration | 300 s default, up to 800 s on Pro | 15 min | CPU-time-limited |
| Ops we own | none | an AWS account, IAM, stage cleanup | the Node compatibility gap |

**Pick: Vercel Pro.** The intent says to use Vercel if it is budget-friendly. At $20/month it is
about 4% of the company budget, it runs NestJS unchanged, and previews with branch-scoped variables
and per-preview Neon branches come built in. Lambda is ~$19/month cheaper at this volume but puts an
AWS account and per-stage cleanup on a one-person team. Revisit when usage passes the $20 credit:
at ~6× the launch workload Lambda's lead becomes real money.

**Database: Neon.** The Free plan has 100 projects, 10 branches per project, 100 CU-hours per
project per month and scale-to-zero after 5 minutes; Launch costs $0.106/CU-hour and
$0.35/GB-month, with extra branches at $1.50 per branch-month ([Neon pricing](https://neon.com/pricing)).
A 0.25 CU production database that never sleeps is 182 CU-hours ≈ $19/month on Launch. Supabase
branching costs $0.01344 per branch-hour, about $9.81 per always-on branch per month
([Supabase pricing](https://supabase.com/pricing)), and Neon's per-preview integration is the one
Vercel lists.

## Verification
**Check:** `node .sdlc/intents/api-platform/check.mjs` (run from that folder). Its CI job is
[`workflows/lab-api-spec.yml`](./workflows/lab-api-spec.yml), waiting to be copied to
`.github/workflows/api-spec.yml`: the agent's token cannot write workflow files. It lints [`openapi.yaml`](./openapi.yaml) with
[`spectral.yaml`](./spectral.yaml) and fails on any error, then lints
[`fixtures/bad.yaml`](./fixtures/bad.yaml) and fails unless every `ringo-*` rule fires there, so a
rule that silently stops matching fails the check. The check caught two real gaps on 2026-12-16:
first no rule fired, because the ruleset targeted only OpenAPI 3.1 and the fixture is 3.0 (now
`formats: [oas3]`); then 3 rules (`ringo-id-prefix`, `ringo-timestamps-iso`, `ringo-error-ref`)
stayed silent because Spectral skips a `pattern` check on a missing field (they now use `schema`
with `required`). Now: 19 rules, 0 errors on the sample, 19 of 19 fire on the fixture.

The workflow templates pass `zizmor --min-severity low` and `lab-api-spec.yml` passes
`sh check-public-ci.sh`. The templates are not run here: they need the API repo, a Vercel project
and a Neon project (see Open questions).

## Rejected alternatives
- **Vercel Hobby.** Its included usage would cover the launch workload, but the strategy reads
  Hobby as non-commercial; confirm against [vercel.com/legal/terms](https://vercel.com/legal/terms)
  before relying on that either way.
- **Cloudflare Workers.** Ringo already runs there and it is cheapest, but NestJS has no supported
  Workers adapter. Choose it if the API is written for Workers (Hono, plain `fetch`) instead.
- **Neon branches from GitHub Actions** (`neondatabase/create-branch-action`). It needs the Neon API
  key in a PR workflow, which `check-public-ci.sh` forbids and fork PRs cannot read. The Vercel
  integration creates the same branch without a secret in CI.
- **A stored `VERCEL_TOKEN`.** A long-lived, team-wide credential; GitHub OIDC with a Vercel policy
  scopes each job to one action.
- **Offset pagination (Clerk).** Rows shift between pages under writes; cursors do not.
- **Path-only versioning (`/v2`).** Every small breaking change would need a new path. Dated
  headers let one client move field by field.

## Out of scope
- The public verdict API: it stays static JSON on a CDN ([`../channels/spec.md`](../channels/spec.md)).
- Writing the NestJS service, choosing an ORM, and dashboard sign-in.
- Creating the Vercel team, Neon project, OIDC policy, GitHub environments, DNS and secrets:
  Ofri's decisions, queued in `~/repos/.decisions/QUEUE.md`.

## Open questions
- Vercel Pro (recommended) or Workers with a non-NestJS framework?
- `api.ringosec.com` or a path on the dashboard's domain?
- Verify at adoption: that a Vercel OIDC policy can allow `promote`, and the Neon integration's
  branch cleanup when a PR closes (otherwise a scheduled job deletes stale branches).
