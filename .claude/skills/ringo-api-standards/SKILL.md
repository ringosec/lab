---
name: ringo-api-standards
description: Use when adding or changing a Ringo API endpoint, OpenAPI spec, webhook or SDK, or when reviewing one. Ringo's REST rules (modelled on WorkOS and Clerk) and the Spectral check that enforces them.
---

# Ringo API standards

The rules live in [`spec.md`](../../../.sdlc/intents/api-platform/spec.md) (R1–R19). Read that
file for the reasoning and the hosting and CI design. This skill is the short form to work from.

**The check:** every rule below that is tagged `[ringo-*]` is enforced by
[`spectral.yaml`](../../../.sdlc/intents/api-platform/spectral.yaml):

```bash
npx -y @stoplight/spectral-cli@6.17.1 lint openapi.yaml \
  --ruleset .sdlc/intents/api-platform/spectral.yaml --fail-severity error
```

A non-zero exit means a rule failed. Fix the spec. Do not change the ruleset to make it pass. To
prove a rule you changed still fires, run `node check.mjs` in that folder; it fails if any rule
stops firing on `fixtures/bad.yaml`.

**Order of work:** change `openapi.yaml` first, run Spectral, then write the handler. The spec is
the source of truth (R1).

Where each rule comes from: [`standards-matrix.md`](../../../.sdlc/intents/api-platform/standards-matrix.md)
lists 80 WorkOS and Clerk conventions, each with a source link, where the two differ, and Ringo's pick.
Read it before you change a rule or add one that WorkOS or Clerk already covers.

## R1 — OpenAPI 3.1, spec-first `[ringo-openapi-3-1, ringo-info-version-date]`
- Do: `openapi: 3.1.0`. Edit the spec in the same PR as the handler, and edit it first.
- Don't: generate the spec from NestJS decorators, or ship a route the spec does not declare.
- Source: Clerk publishes dated OpenAPI files, [clerk/openapi-specs](https://github.com/clerk/openapi-specs).

## R2 — Resource-oriented REST `[ringo-path-shape, ringo-operation-id-camel, ringo-snake-case-fields, ringo-server-https-root]`
- Do: `/v1/<plural_snake_case>/{id}`, camelCase `operationId`, snake_case JSON fields.
- Don't: verbs in paths (`/getRepos`), camelCase fields (`fullName`).
```http
GET /v1/webhook_endpoints/we_01JF8Y…   operationId: getWebhookEndpoint
{ "full_name": "acme/api" }            not { "fullName": … }
```
- Source: WorkOS [User object](https://workos.com/docs/reference/authkit/user).

## R3 — Prefixed IDs, `object`, ISO timestamps `[ringo-id-prefix, ringo-object-field, ringo-object-const, ringo-timestamps-iso]`
- Do: `id` is `<type>_<ULID>` and its schema has a `pattern` starting with that prefix. Every
  resource has `object: "<type>"`. Every `*_at` field is `format: date-time`.
- Don't: bare UUIDs, integer epoch timestamps, resources without `object`.
```json
{ "id": "repo_01JF8Y2C9Q7W3K6T1N4V5B8M0X", "object": "repo",
  "created_at": "2026-12-16T09:30:00Z" }
```
- Source: WorkOS IDs are prefix + ULID with `object` ([User](https://workos.com/docs/reference/authkit/user));
  Clerk prefixes too and returns `object` ([Backend API](https://clerk.com/docs/reference/backend/overview.md)).

## R4 — Cursor pagination `[ringo-list-params, ringo-list-envelope, ringo-limit-bounds, ringo-order-enum, ringo-query-param-snake]`
- Do: list endpoints take `before`, `after`, `limit` (1–100, default 10) and `order`, and return
  the list envelope.
- Don't: `page`/`offset`, a bare array, `items`, `total_count`.
```http
GET /v1/repos?limit=2&after=repo_01JF…
{ "object": "list", "data": [ … ],
  "list_metadata": { "before": "repo_01JE…", "after": "repo_01JG…" } }
```
- Source: WorkOS [Pagination](https://workos.com/docs/reference/pagination). Clerk uses offsets
  ([paginated response](https://clerk.com/docs/reference/backend/types/paginated-resource-response));
  we do not, because offsets skip or repeat rows when data changes between pages.

## R5 — One error envelope `[ringo-error-ref, ringo-error-envelope, ringo-unauthorized, ringo-validation-422]`
- Do: every 4xx/5xx is a `$ref` to `#/components/responses/*`, and the body is `Error`.
- Don't: inline error schemas, `{ "detail": … }`, HTML error pages.
```json
422 { "code": "validation_failed", "message": "url is not https.",
      "errors": [ { "field": "url", "code": "invalid_scheme", "message": "Must be https." } ] }
```
- Source: Clerk `{errors:[{code,message,long_message,meta}]}`
  ([errors](https://clerk.com/docs/guides/development/errors/backend-api.md)); WorkOS documents
  status codes only ([errors](https://workos.com/docs/reference/errors)).

## R6 — Idempotency keys `[ringo-idempotency-key, ringo-idempotency-conflict]`
- Do: every POST declares the `Idempotency-Key` header. The same key with the same body within
  24 hours replays the first response; the same key with a different body returns 409.
- Don't: a POST that can create two resources when it is retried.
```http
POST /v1/webhook_endpoints
Idempotency-Key: 5d1c…    → 201 the first time, the same 201 on retry
```
- Source: neither WorkOS nor Clerk documents this; we follow
  [Stripe](https://docs.stripe.com/api/idempotent_requests).

## R7 — Dated versions `[ringo-version-header, ringo-deprecation-sunset]`
- Do: every operation accepts `Ringo-Version: YYYY-MM-DD`. A request without it uses the version
  pinned to its key. A breaking change ships as a new date.
- Don't: `/v2` for a field change, or a breaking change without a new date (oasdiff fails the PR).
- Source: Clerk `Clerk-API-Version`
  ([versioning](https://clerk.com/docs/guides/development/upgrading/versioning)).

## R8 — Signed webhooks `[ringo-webhook-event-name, ringo-webhook-signed, ringo-event-envelope]`
- Do: name events `<resource>.<past_verb>`. Sign them per [Standard Webhooks](https://www.standardwebhooks.com/)
  with a `whsec_` secret. Keep `webhook-id` the same across retries. Receivers reject timestamps
  more than 5 minutes old.
- Don't: `VerdictCreated`, unsigned events, a new ID on retry.
```http
webhook-id: evt_01JF…
webhook-timestamp: 1765877400
webhook-signature: v1,K5oZfzN95Z9UVu1EsfQmfVNQhnkZ2pj9o9NDN/H/pI4=
{ "id": "evt_01JF…", "object": "event", "event": "verdict.created", "data": { … } }
```
The signed content is `<webhook-id>.<webhook-timestamp>.<raw body>`, signed with HMAC-SHA256.
- Source: Clerk via Svix ([webhooks](https://clerk.com/docs/guides/development/webhooks/overview));
  WorkOS `WorkOS-Signature: t=…,v1=…` ([webhooks](https://workos.com/docs/events/data-syncing/webhooks)).

## R9 — Rate limits and request IDs `[ringo-rate-limited, ringo-success-headers, ringo-request-id-errors]`
- Do: every operation declares a 429 response with `Retry-After`. Every 2xx declares
  `X-Request-Id` and `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset`.
- Don't: return a 429 without `Retry-After`, or omit the request ID that support needs to trace
  a call.
```http
200  X-Request-Id: req_01JF…  RateLimit-Limit: 600  RateLimit-Remaining: 598  RateLimit-Reset: 41
429  Retry-After: 41
```
- Source: WorkOS [rate limits](https://workos.com/docs/reference/rate-limits); Clerk
  [system limits](https://clerk.com/docs/guides/how-clerk-works/system-limits).

## R10 — Scoped secret keys `[ringo-bearer-auth, ringo-bearer-scheme, ringo-scopes, ringo-forbidden]`
- Do: send `Authorization: Bearer sk_test_…` or `sk_live_…`. Every operation declares
  `x-ringo-scopes: [<resource>:read|write]`.
- Don't: unauthenticated operations (other than the static verdict API, which lives outside this
  spec), or one scope for everything.
```yaml
get:
  operationId: listRepos
  security: [ { bearer: [] } ]
  x-ringo-scopes: [repos:read]
```
- Source: Clerk `sk_test_`/`sk_live_`
  ([env vars](https://clerk.com/docs/guides/development/clerk-environment-variables.md)); WorkOS `sk_`
  keys per environment ([API keys](https://workos.com/docs/reference/api-keys)).

## Not checked by Spectral: check these in review
- **R11 — Generated docs and SDK.** Docs render from `openapi.yaml`. The TypeScript client is
  generated types over `fetch`, with zero runtime dependencies. Never hand-edit generated files.
- **R12 — Breaking changes.** oasdiff fails a PR on `ERR`. Schemathesis runs against each preview.
- **R13–R14 — Environments and CI.** No secret in any `pull_request` workflow. Deploys
  authenticate with OIDC. Migrations are expand-then-contract: add first, remove a release later.
- **R15 — Monorepo boundaries.** `apps/*` imports only `packages/*`. Shared code goes in
  `packages/api-core` (errors, IDs, pagination, signing), `api-spec` or `api-sdk`.
- **R16–R18 — Turbo.** Build and deploy only affected apps (`turbo-ignore`). Remote cache is
  optional for forks. Shared secrets sit at org level once there is more than one repo.
- **R19 — One function per NestJS app.** Create the Nest app once per instance and reuse it.
  Measure cold-start time before tuning it.

Identity is WorkOS (R20–R24 in the spec). Spectral holds the back-office boundary
`[ringo-no-internal-paths]`, per-endpoint limits `[ringo-rate-limit-format]` and 403 `[ringo-forbidden]`;
check the rest in review:
- **R20 — Staff access.** Only through WorkOS impersonation (reason required, 60 min, `act` claim).
  An impersonated session can't write keys, webhook secrets or billing; every request it makes is audited.
- **R21 — Back office.** Lives in `apps/admin` with WorkOS sign-in and required MFA. Staff get
  Support Viewer by default. Never add `/admin`, `/internal` or `/staff` paths to `openapi.yaml`.
- **R22 — Audit logs.** Every write is a WorkOS Audit Logs event: `action` (webhook name), `actor{type,id}`,
  `targets[]`, `context`, `occurred_at`.
- **R23 — Customer admins.** Use WorkOS Admin Portal links, minted only for the organization admin role.
- **R24 — Applications and limits.** One WorkOS application per Ringo surface. API keys are Ringo's own
  (named, shown once, revocable, `last_used_at`). A stricter limit goes on the operation as
  `x-ringo-rate-limit: <n>/<s>s per key|ip|organization`.

## Review checklist
1. Spectral exits 0 on the changed `openapi.yaml`.
2. The handler's responses match the spec: IDs, `object`, error codes and headers.
3. New POSTs dedupe on `Idempotency-Key`.
4. New webhook events are added to the spec's `webhooks:` and signed.
5. Any breaking change has a new `Ringo-Version` date and a changelog entry.
6. New writes emit an audit event and return 403 to an impersonated session where R20 says so.
