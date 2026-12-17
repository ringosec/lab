# WorkOS and Clerk API conventions, and Ringo's pick

Every convention WorkOS and Clerk document for their server APIs, read from their docs on
2026-12-17. Each row gives the Ringo pick and the rule in [`spec.md`](./spec.md) that holds it.
Where Spectral can check the pick, the row names the [`spectral.yaml`](./spectral.yaml) rule, and
`node check.mjs` proves that rule fires on `fixtures/bad.yaml`. "review" means a person checks it
in code review, or a runtime test does.

"n/d" means not documented on the pages read; the linked page is the one that was checked.
Clerk's Backend API reference pages returned 404, so the Clerk column relies on its guides and
its published OpenAPI file ([C-oas]), which was cut off partway. A Clerk n/d may therefore be a
gap in what was read, not in what Clerk does.

Ringo uses WorkOS for identity (decided 2026-12-17), so rows 58–80 (rate limits in detail, staff
access, back office, applications) adopt WorkOS's products, and Clerk was not researched for them: "—".

How to choose: if both companies agree, Ringo does the same. If they differ, Ringo takes the
option a client can use without reading our docs first. Where neither documents a convention,
Ringo takes the published standard (IETF, Standard Webhooks) or Stripe's.

| # | Convention | WorkOS | Clerk | Where they differ | Ringo pick | Rule · Spectral |
|---|---|---|---|---|---|---|
| 1 | Base URL | `https://api.workos.com`, no version segment [W-ev] | `https://api.clerk.com/v1` [C-be] | Clerk puts `/v1` in the base | `https://api.ringosec.com`; `/v1` starts every path | R2 · `ringo-server-https-root`, `ringo-path-shape` |
| 2 | HTTPS only | Requests must use HTTPS [W-keys] | https base URL [C-be] | — | https only, origin without a path | R2 · `ringo-server-https-root` |
| 3 | Version selection | n/d [W-ref] | `Clerk-API-Version: YYYY-MM-DD` header, or `__clerk_api_version` query, not both [C-ver] | WorkOS has no dated versions | `Ringo-Version: YYYY-MM-DD` header only; no query alias | R7 · `ringo-version-header` |
| 4 | Default version | n/d [W-ref] | Each SDK sends its own version; default `v1` [C-be] | — | The version pinned on the key | R7 · review |
| 5 | Version support | n/d [W-ref] | Major SDK versions get 1 year of LTS; old SDKs keep working [C-ver] | — | A dated version works at least 12 months after it is replaced | R7 · review |
| 6 | Deprecation marking | Field marked deprecated in the reference (`status` → `state`) [W-conn] | Breaking changes listed per version, with migration guides [C-ver] | Field-level vs per-version | `deprecated: true` plus `x-ringo-sunset: YYYY-MM-DD` | R7 · `ringo-deprecation-sunset` |
| 7 | Changelog | n/d [W-ref] | Upgrade guide per Core release, migration guide per API version [C-ver] | — | A changelog entry for each dated version; oasdiff blocks unannounced breaking changes | R12 · review (oasdiff) |
| 8 | OpenAPI publication | No spec published [W-ref] | Public `clerk/openapi-specs`, one dated YAML file per version [C-repo] | Only Clerk publishes one | Publish the spec; `info.version` is the version date | R1 · `ringo-openapi-3-1`, `ringo-info-version-date` |
| 9 | Spec format | n/d | OpenAPI 3 with `x-speakeasy-*` extensions [C-oas] | — | OpenAPI 3.1, written before the code | R1 · `ringo-openapi-3-1` |
| 10 | Auth scheme | `Authorization: Bearer <key>` [W-keys] | Secret key as a bearer token [C-be] | — | HTTP bearer is the only scheme | R10 · `ringo-bearer-auth`, `ringo-bearer-scheme` |
| 11 | Secret key prefix | `sk_` [W-keys] | `sk_test_` / `sk_live_` [C-prod] | Clerk's prefix names the environment | `sk_test_` / `sk_live_` | R10 · review (runtime) |
| 12 | Public client key | `client_…` id sent in the body [W-env] | `pk_test_` / `pk_live_` [C-prod] | Id vs key | None until a browser SDK exists | R10 · review |
| 13 | Key scoping | One key per app per environment; scopes n/d [W-keys] | M2M tokens `mt_`, scoped to machines `mch_` [C-m2m] | Clerk scopes by caller | Per-key scopes `resource:read\|write` on every operation | R10 · `ringo-scopes` |
| 14 | Test vs live | Staging and production share nothing [W-env] | Development and production instances, separate keys [C-prod] | — | Test and live data never mix; the key prefix picks the mode | R13 · review |
| 15 | Test rate limits | Same limit in staging and production [W-rl] | Dev 100 / 10 s, prod 2,000 / 10 s [C-lim] | Clerk throttles dev | Same limit in both, so tests are realistic | R9 · review |
| 16 | CORS | Per-app CORS origins, managed by an API [W-cors] | n/d; secret key must stay off the frontend [C-be] | — | No CORS; secret keys are server-side only | R10 · review |
| 17 | ID format | `<prefix>_<ULID>`, e.g. `conn_01E4…` [W-pag] | n/d [C-oas] | — | `<type>_<ULID>` | R3 · `ringo-id-prefix` |
| 18 | ID prefixes | `user_`, `org_`, `conn_`, `directory_`, `event_`, `we_` [W-org][W-evts][W-whe] | n/d [C-oas] | — | Short type name: `repo_`, `we_`, `evt_`, `req_` | R3 · `ringo-id-prefix` |
| 19 | `object` field | On every object: `"user"`, `"organization"`… [W-user] | `"event"` on webhooks; resources n/d [C-wh] | — | On every resource, as a `const` of its type | R3 · `ringo-object-field`, `ringo-object-const` |
| 20 | Timestamp format | ISO 8601 UTC with ms, `2026-01-15T12:00:00.000Z` [W-user] | Integer epoch milliseconds [C-oas] | Format | ISO 8601 `date-time` | R3 · `ringo-timestamps-iso` |
| 21 | Timestamp names | `created_at`, `updated_at`, `last_sign_in_at` [W-user] | `created_at`, `updated_at` [C-oas] | — | `<event>_at` | R3 · `ringo-timestamps-iso` |
| 22 | Field casing | snake_case [W-user] | snake_case [C-oas] | — | snake_case | R2 · `ringo-snake-case-fields` |
| 23 | Nullability | Optional fields listed; `external_id: null` clears it [W-conn] | n/d [C-oas] | — | Every field always present; `null` when unset (`type: [x, 'null']`) | R3 · review |
| 24 | metadata / external_id | `metadata` object; `external_id` with lookup `GET …/external_id/{id}` [W-org] | n/d on pages read [C-be] | — | `metadata` and `external_id` only where a customer maps their own records | R3 · review |
| 25 | Path shape | REST resources, snake_case (`/user_management/users`) [W-ev] | `/v1/users` [C-be] | — | `/v1/<plural_snake>/{id}`, no verbs | R2 · `ringo-path-shape` |
| 26 | Operation names | n/d; SDK method names per language [W-sdk] | operationIds drive generated SDKs [C-oas] | — | camelCase `operationId` | R2 · `ringo-operation-id-camel` |
| 27 | List params | `before`, `after`, `limit`, `order` [W-pag] | `limit`, `offset`; optional cursor `starting_after` / `ending_before` [C-oas] | Cursor vs offset | WorkOS cursors | R4 · `ringo-list-params` |
| 28 | Page size | `limit` 1–100, default 10 [W-ev] | n/d [C-oas] | — | 1–100, default 10 | R4 · `ringo-limit-bounds` |
| 29 | Sort | `order=asc\|desc` [W-pag] | `order_by=-created_at` [C-oas] | Param shape | `order=asc\|desc`, default `desc` | R4 · `ringo-order-enum` |
| 30 | List envelope | `data`, `list_metadata{before,after}`; `/events` adds `object:"list"` [W-pag][W-ev] | Bare array, or `{data, total_count}` [C-pag] | Shape | `{object:"list", data, list_metadata:{before,after}}` | R4 · `ringo-list-envelope` |
| 31 | End of list | `after: null` [W-pag] | `has_next_page` in cursor mode [C-oas] | — | `list_metadata.after: null` | R4 · review |
| 32 | Filtering | Query params named after the field (`state`, `organization_id`, `events[]`) [W-conn][W-ev] | n/d [C-oas] | — | snake_case query params named after the field | R4 · `ringo-query-param-snake` |
| 33 | Time-range filter | `range_start` / `range_end`, ISO 8601 with `Z` [W-ev] | Millisecond epoch filters [C-oas] | Format | `range_start` / `range_end`, ISO 8601 | R4 · `ringo-query-param-snake` |
| 34 | Expand / include | n/d [W-ref] | n/d [C-oas] | — | No expand; return ids and let the client fetch | R4 · review |
| 35 | Error body | Status codes only; body n/d [W-err] | `{errors:[{code,message,long_message,meta}]}` [C-err] | Only Clerk has a body | `{code, message, errors?:[{field,code,message}]}` | R5 · `ringo-error-envelope`, `ringo-error-ref` |
| 36 | Error codes | n/d [W-err] | Stable snake_case `code`, e.g. `access_policies_not_enabled` [C-err] | — | Stable snake_case `code`; `message` may change | R5 · review |
| 37 | Status mapping | 400, 401, 403, 404, 422, 429, 5xx [W-err] | 400–423, 429, 500, 503 [C-err] | Clerk uses more codes | 401 and 403 on every op; 404 by id; 409 conflict; 422 validation; 429 | R5 · `ringo-unauthorized`, `ringo-forbidden`, `ringo-validation-422` |
| 38 | Validation errors | 422 "Validation failed", no detail [W-err] | 422 with `meta.param_name` [C-err] | Only Clerk names the field | 422 with `errors[].field` | R5 · `ringo-validation-422` |
| 39 | Rate-limit unit | 6,000 / 60 s per key; stricter per endpoint [W-rl] | 2,000 / 10 s per instance; stricter per endpoint [C-lim] | Per key vs per instance | Per key, published per endpoint | R9 · review |
| 40 | 429 behaviour | `Retry-After` if present, else backoff with jitter [W-rl] | `Retry-After` seconds; some 429s omit it [C-lim] | — | 429 always sends `Retry-After` | R9 · `ringo-rate-limited` |
| 41 | Rate-limit headers | n/d [W-rl] | n/d [C-lim] | — | IETF `RateLimit-Limit/Remaining/Reset` on 2xx [IETF-RL] | R9 · `ringo-success-headers` |
| 42 | Request id | n/d [W-err] | n/d [C-err] | — | `X-Request-Id: req_…` on every response, errors included | R9 · `ringo-success-headers`, `ringo-request-id-errors` |
| 43 | Idempotency | n/d [W-org-create] | n/d [C-err] | — | `Idempotency-Key` on POST, replayed for 24 h; 409 for a different body [Stripe] | R6 · `ringo-idempotency-key`, `ringo-idempotency-conflict` |
| 44 | Event naming | `resource.action`, may nest (`dsync.user.created`) [W-evts] | `resource.action` (`user.created`) [C-wh] | WorkOS nests | `resource.past_verb`, one dot | R8 · `ringo-webhook-event-name` |
| 45 | Event envelope | `{object:"event", id, event, data, created_at, context?}` [W-evts] | `{object:"event", type, data, timestamp(ms), instance_id}` [C-wh] | Name field and time format | `{id: evt_…, object:"event", type, created_at, data}` (`type` as in Standard Webhooks) | R8 · `ringo-event-envelope` |
| 46 | Signature | `WorkOS-Signature: t=<ms>,v1=<hex HMAC-SHA256>` over `t.body` [W-wh] | Svix headers (`svix-id`…) [C-wh] | Proprietary vs Svix | Standard Webhooks `webhook-id/-timestamp/-signature` [SW] | R8 · `ringo-webhook-signed` |
| 47 | Signing secret | `whsec_…` per endpoint [W-wh] | Per endpoint, via Svix [C-wh] | — | `whsec_…`, shown on create only | R8 · review |
| 48 | Replay window | SDK `tolerance`, 3–5 min typical [W-wh] | n/d [C-wh] | — | Reject timestamps more than 5 min old | R8 · review |
| 49 | Dedupe key | Event `id` [W-evts] | `svix-id`, same across retries [C-wh] | — | `webhook-id` = event id, same across retries | R8 · review |
| 50 | Retries | Up to 6 over 3 days in production; minutes in staging [W-wh] | Until 2xx or retries run out (Svix schedule) [C-wh] | — | Exponential backoff for 3 days, then disable the endpoint and notify | R8 · review |
| 51 | Ordering | Duplicates and out-of-order delivery possible; compare `updated_at` [W-wh] | n/d [C-wh] | — | At least once, unordered; documented | R8 · review |
| 52 | Manual replay | Manual retry in the dashboard [W-wh] | Replay up to 30 days (7 for `user.deleted`) [C-wh] | Retention | Replay up to 30 days | R8 · review |
| 53 | Events API | `GET /events`: `events[]`, `after`, `limit`, `range_start/end`, oldest first [W-ev] | None; fetch current state [C-wh] | Only WorkOS has one | `GET /v1/events` with the same params; 30-day retention | R8 · review |
| 54 | Delivery IPs | 15 fixed IPs to allowlist [W-wh] | n/d [C-wh] | — | No IP list; the signature is the trust check | R8 · review |
| 55 | Webhook endpoints | `webhook_endpoint` (`we_`): `endpoint_url`, `secret`, `status`, `events[]` [W-whe] | Managed in the Svix dashboard [C-wh] | API vs dashboard | `webhook_endpoint` resource (`we_`): `url`, `events`, secret on create | R8 · `ringo-id-prefix` |
| 56 | SDK languages | 10 languages [W-sdk] | JavaScript backend SDK [C-be] | Breadth | TypeScript first, then on demand | R11 · review |
| 57 | SDK generation | n/d [W-sdk] | Generated from the spec (inferred from `x-speakeasy-*`) [C-oas] | — | Generated from `openapi.yaml`, zero runtime dependencies | R11 · review |
| 58 | Rate-limit key | Per API key; per IP for unauthenticated sign-in endpoints [W-rl] | Per instance [C-lim] | Per key vs per instance | Per key; per IP only where there is no key | R9 · review |
| 59 | Stricter endpoint limits | Listed per endpoint, e.g. `DELETE /organizations` 50 / 60 s, `/user_management` writes 500 / 10 s [W-rl] | Some endpoints stricter, not listed [C-lim] | WorkOS publishes the numbers | Written on the operation: `x-ringo-rate-limit: 100/60s per organization` | R24 · `ringo-rate-limit-format` |
| 60 | Raising a limit | Sandbox quota lifted by billing or support; others n/d [W-rl] | — | — | Same numbers in test and live; raised per organization on request | R9 · review |
| 61 | 401 vs 403 | 401 missing or wrong key; 403 valid key without permission [W-keys] | 401 / 403 [C-err] | — | 401 for a missing or bad key; 403 for a missing scope or an impersonated write | R10 · `ringo-unauthorized`, `ringo-forbidden` |
| 62 | Staff impersonation | AuthKit impersonation, off by default, an Admin turns it on per environment [W-imp] | — | — | WorkOS impersonation is the only way staff reach customer data | R20 · review |
| 63 | Impersonation reason | Required; recorded on `session.created` [W-imp] | — | — | Required, and also written to the Ringo audit log | R20, R22 · review |
| 64 | Impersonation lifetime | 60 minutes [W-imp] | — | — | 60 minutes (WorkOS's limit) | R20 · review |
| 65 | Actor marking | `act` claim with the impersonator's email; `impersonator{email,reason}` on authenticate [W-imp] | — | — | The API reads `act`; the dashboard shows a staff banner | R20 · review |
| 66 | Impersonated access | Same access as the user; customize for sensitive apps [W-imp] | — | — | No writes to keys, webhook secrets or billing (403) | R20 · `ringo-forbidden` |
| 67 | Staff roles | Admin, Developer, Sandbox Developer, Support, Support Viewer [W-roles] | — | — | Staff get Support Viewer by default; Admin only for the founders | R21 · review |
| 68 | Staff sign-in | Dashboard SSO and required MFA [W-dauth] | — | — | Required MFA; SSO once Ringo has its own IdP | R21 · review |
| 69 | Back-office surface | The WorkOS dashboard; no internal API published [W-sec] | — | — | `apps/admin`, signed in through WorkOS; no `/admin`, `/internal`, `/staff` paths in the public spec | R21 · `ringo-no-internal-paths` |
| 70 | Audit event shape | `action`, `actor{type,id}`, `targets[]`, `context{location,user_agent}`, `occurred_at` [W-audit] | — | — | WorkOS Audit Logs, that schema; `action` uses the webhook names | R22 · review |
| 71 | What is audited | Customer-defined [W-audit] | — | — | Every write by key, user, staff or impersonated session; key create and revoke | R22 · review |
| 72 | Audit retention | 30 days default; 1 month to 10 years; never shortened [W-audit] | — | — | 1 year (cost is Ofri's call, queued) | R22 · review |
| 73 | Audit export | CSV up to 31 days; Log Streams to a SIEM [W-audit] | — | — | Through the Admin Portal `audit_logs` and `log_streams` intents | R22, R23 · review |
| 74 | Customer IT admin | Admin Portal link per organization and intent; expires in 5 minutes; revoke by `external_user_id` [W-portal] | — | — | Admin Portal; the link endpoint requires the organization admin role | R23 · review |
| 75 | Domain verification | Admin Portal `domain_verification` intent [W-portal] | — | — | Same | R23 · review |
| 76 | Applications | A default application per environment, more with their own client id, keys and sessions [W-apps] | — | — | One WorkOS application each for the dashboard and the back office | R24 · review |
| 77 | Customer API keys | `sk_`, one per application per environment, shown once [W-keys] | `sk_test_` / `sk_live_` [C-prod] | — | Ringo's own keys: many per organization, named, shown once, revocable, `last_used_at` | R10, R24 · review |
| 78 | Machine clients | n/d [W-connect] | M2M tokens `mt_` [C-m2m] | — | None; secret keys cover server-to-server until a customer asks | R24 · review |
| 79 | Permission names | Custom roles with permissions in the session JWT [W-rbac] | `org:feature:action` [C-oas] | Format | WorkOS RBAC with `resource:read\|write`, the same strings as key scopes | R10 · `ringo-scopes` |
| 80 | IP allowlists | n/d [W-sec] | — | — | None; keys and scopes are the control | R10 · review |

## Sources

WorkOS
- [W-ref]: https://workos.com/docs/reference
- [W-pag]: https://workos.com/docs/reference/pagination
- [W-err]: https://workos.com/docs/reference/errors
- [W-rl]: https://workos.com/docs/reference/rate-limits
- [W-ev]: https://workos.com/docs/reference/events
- [W-evts]: https://workos.com/docs/events
- [W-wh]: https://workos.com/docs/events/data-syncing/webhooks
- [W-whe]: https://workos.com/docs/reference/webhook-endpoints
- [W-keys]: https://workos.com/docs/reference/api-keys
- [W-env]: https://workos.com/docs/authkit/environments
- [W-cors]: https://workos.com/docs/reference/authkit/cors
- [W-user]: https://workos.com/docs/reference/user-management/user
- [W-org]: https://workos.com/docs/reference/organization
- [W-org-create]: https://workos.com/docs/reference/organization/create
- [W-conn]: https://workos.com/docs/reference/sso/connection
- [W-sdk]: https://workos.com/docs/reference/client-libraries
- [W-imp]: https://workos.com/docs/authkit/impersonation
- [W-roles]: https://workos.com/docs/dashboard/members-and-roles
- [W-dauth]: https://workos.com/docs/dashboard/authentication
- [W-sec]: https://workos.com/docs/dashboard/security
- [W-audit]: https://workos.com/docs/audit-logs
- [W-portal]: https://workos.com/docs/admin-portal
- [W-apps]: https://workos.com/docs/authkit/applications
- [W-connect]: https://workos.com/docs/reference/workos-connect
- [W-rbac]: https://workos.com/docs/rbac

Clerk
- [C-be]: https://clerk.com/docs/reference/backend/overview
- [C-ver]: https://clerk.com/docs/guides/development/upgrading/versioning
- [C-err]: https://clerk.com/docs/guides/development/errors/backend-api
- [C-lim]: https://clerk.com/docs/guides/how-clerk-works/system-limits
- [C-wh]: https://clerk.com/docs/guides/development/webhooks/overview
- [C-prod]: https://clerk.com/docs/guides/development/deployment/production
- [C-m2m]: https://clerk.com/docs/guides/development/machine-auth/m2m-tokens
- [C-pag]: https://clerk.com/docs/reference/backend/types/paginated-resource-response
- [C-repo]: https://github.com/clerk/openapi-specs
- [C-oas]: https://raw.githubusercontent.com/clerk/openapi-specs/main/bapi/2025-11-10.yml

Other
- [Stripe]: https://docs.stripe.com/api/idempotent_requests
- [SW]: https://www.standardwebhooks.com/
- [IETF-RL]: https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/
