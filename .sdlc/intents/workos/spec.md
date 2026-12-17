# Design: sign-in with WorkOS

Intent: [`intent.md`](./intent.md). **Status:** draft, waiting for Ofri's acceptance. Researched 2026-12-17
from the WorkOS docs pages linked below.

## Requirements

- **R1 No sign-in on free paths.** `/api/entitlement`, every static page and the Action work signed out, exactly as they do today.
- **R2 GitHub is the only production sign-in.** `GET /api/auth/signin?org=<login>` redirects (302)
  to AuthKit's authorize URL with `provider=GitHubOAuth` and the GitHub scope `read:org`
  ([GitHub social login](https://workos.com/docs/authkit/social-login/github)). `state` is a random
  nonce, also set as a short-lived `HttpOnly` cookie, and the callback rejects any mismatch.
- **R3 Prove the org at the callback.** `GET /api/auth/callback?code=` exchanges the code
  (`POST /user_management/authenticate`, `grant_type=authorization_code`). It uses the GitHub token
  once, to call `GET /user/memberships/orgs/{org}`, then drops it. If the role is `admin`, or the
  GitHub login equals `org` (a personal account), the Worker finds or creates the WorkOS
  organization with `external_id = org`
  ([create organization](https://workos.com/docs/reference/organization/create)). It then finds or
  creates the user's membership with `role_slug=admin`
  ([create membership](https://workos.com/docs/reference/authkit/organization-membership/create)).
- **R4 Session is a sealed cookie, no store.** `ringo_session` holds the access and refresh tokens,
  encrypted with AES-GCM under `WORKOS_COOKIE_PASSWORD`. The cookie is `HttpOnly`, `Secure`,
  `SameSite=Lax` and `Path=/api`. `session(env, request)` decrypts it, verifies the access token's
  RS256 signature against WorkOS's JWKS with WebCrypto, and uses the refresh token once when the
  access token has expired. It returns `{ userId }` or `null`.
- **R5 Checkout requires an admin of that org.** `canBuy(env, userId, org)` is true only when the user
  has an active membership with role `admin` in the WorkOS organization whose `external_id` is `org`.
  `/api/checkout` answers 401 when signed out and 403 when `canBuy` is false. Neither answer
  calls Stripe. When the answer is yes, the subscription also gets `metadata.workos_org_id`.
- **R6 Entitlement is unchanged.** Stripe `metadata.github_org` stays the only entitlement key, so the Action never needs a session.
- **R7 Staging and production differ only by keys.** `WORKOS_API_KEY`, `WORKOS_CLIENT_ID` and
  `WORKOS_COOKIE_PASSWORD` are Worker secrets per environment. Password sign-in is turned on in
  staging only, for the check's test users. Production has GitHub only.
- **R8 One check, any environment.** `npm run check:signin` runs the code paths in R4 and R5
  against WorkOS staging, using the test users in `test/fixtures.json` (`workos`). It exits non-zero
  on the first broken rule and refuses a production key.

## Design

In `ringosec/worker.mjs`, next to `stripe()`:

```
workos(env, path, params)        plain fetch to api.workos.com with Bearer WORKOS_API_KEY (like stripe())
seal / unseal(env, value)        AES-GCM via crypto.subtle, key = SHA-256(WORKOS_COOKIE_PASSWORD)
session(env, request)            R4: unseal cookie -> verify JWT (JWKS cached per isolate) -> { userId } | null
canBuy(env, userId, org)         R5: GET /organizations/external_id/{org}, list memberships for user + org
GET /api/auth/signin             R2
GET /api/auth/callback           R3, then Set-Cookie and 303 to /?org=<org>#pricing
POST /api/auth/signout           clears the cookie
checkout(env, url, form, request)  adds session + canBuy before the Stripe call (R5)
```

The site's pricing form posts to `/api/checkout` as it does today. When the answer is 401, the form
first sends the person to `/api/auth/signin?org=<org>`. The Customer Portal link stays a plain link.

**Why plain `fetch`:** the Worker already talks to Stripe this way. It needs four WorkOS calls and
one JWT verify, and WebCrypto verifies RS256 natively. `@workos-inc/node` comes in only if a fifth
call or AuthKit's session helpers would be simpler than ~40 lines. No interlace package covers OAuth
or JWT verification, so none applies here.

**The test users** (staging only): `ringosec-check-admin@example.com` (admin of the fixture org),
`ringosec-check-member@example.com` (member) and `ringosec-check-outsider@example.com` (no membership).
The check finds or creates them with `email_verified: true`
([create user](https://workos.com/docs/reference/authkit/user/create)), sets a fresh random
password on every run, and signs each one in with `grant_type=password`
([password authentication](https://workos.com/docs/reference/authkit/authentication/password.md)).
No password is stored anywhere. The fixture org's `external_id` is the Stripe fixture
`subscribedOrg`, so later checks can join a session to an entitlement.

The check, `ringosec/scripts/check-signin.mjs`, works the same way as `check-entitlement.mjs`:
1. Read the key from `WORKOS_API_KEY`, or else from the macOS keychain (service `ringosec-workos-staging`).
   Assert it is a staging key, and stop if it is not.
2. Find or create the fixture org, the three users and the two memberships.
3. Sign in each user. Seal their tokens into a cookie and build a `Request`.
4. Assert that `session()` returns that user. A cookie with one changed byte returns `null`, and a
   request with no cookie returns `null`.
5. Assert `canBuy`: the admin passes for the fixture org. The member, the outsider, and the
   admin asking about `unsubscribedOrg` all fail.
6. Assert `checkout()` returns 401 with no cookie and 403 for the member. It is given a Stripe key
   that throws if it is used, so neither answer reaches Stripe.
7. Assert `GET /api/auth/signin?org=` returns 302 to the AuthKit authorize URL with `provider=GitHubOAuth`.

`check:live` gains one line: production `/api/auth/signin` redirects to AuthKit (no secret needed).

Order of work: Ofri's staging steps (QUEUE.md) → fixtures (done in this PR) → `check-signin.mjs`
failing → `seal`/`session` → `canBuy` → routes → form change → `check:live` line → TESTING.md rows → production keys (Deploy gate).

## Verification

`check:signin` fails today because `session` and `canBuy` do not exist in `worker.mjs`. It passes
once R4 and R5 hold for all three users against WorkOS staging.

**Check:** `cd ringosec && npm run check:signin`

(The secrets are `WORKOS_API_KEY` and `WORKOS_COOKIE_PASSWORD`, taken from the environment or from the keychain
service `ringosec-workos-staging`. In CI they are the repo secrets `WORKOS_STAGING_API_KEY` and
`WORKOS_STAGING_COOKIE_PASSWORD`. `WORKOS_CLIENT_ID` is not a secret and lives in `test/fixtures.json`
once the staging environment exists.)

## To confirm in Build step 1 (the docs pages were silent)

- The staging key prefix. Assumed `sk_test_`; the guard in step 1 matches whatever the real staging key starts with.
- The JWKS URL for User Management tokens. Assumed `https://api.workos.com/sso/jwks/<client_id>`;
  [Connect tokens](https://workos.com/docs/authkit/connect/oauth/verifying-tokens) use `https://<authkit_domain>/oauth2/jwks`.
- That the code exchange returns the GitHub access token when `read:org` is requested. If it does
  not, the fallback is to read org admins with the Ringo Security GitHub App's installation token
  (`GET /orgs/{org}/memberships/{login}`). That works only for orgs that installed the App.

## Not covered by the check

The real GitHub hop in R3 needs a human GitHub login. It is covered once per environment by a manual
sign-in on staging, recorded in TESTING.md, and by `check:live`'s redirect line. The decision after
it, `canBuy`, is fully covered.

## Rejected alternatives

- **Email and password or magic link in production:** both need mail from us, and we have no
  address. Every customer already has GitHub.
- **Signing in through the GitHub App's user authorization instead of WorkOS:** this works for sign-in,
  but it gives us no organizations, SSO, audit logs or MCP OAuth server later. Those are why WorkOS is in
  [third-parties](https://github.com/ringosec/foundation/blob/main/strategy/third-parties.md).
- **Workers KV for sessions:** it is new hosted state. A sealed cookie holds the same two tokens.
- **Checking org membership with the JWT role claim:** the role claim needs a JWT template and an
  org-scoped session. The two API calls in R5 happen only at checkout, so they cost nothing that matters.
- **Gating `/api/entitlement`:** the Action would then need a secret. The answer (active or not, and a
  repo count) is not sensitive.

## Out of scope

- The MCP connectors' OAuth. Later, AuthKit becomes the authorization server for `ringosec/mcp`, with
  Client ID Metadata Documents and Dynamic Client Registration turned on for older clients
  ([MCP](https://workos.com/docs/authkit/mcp)). A connector token whose `org_id` is a WorkOS
  organization reads that org's private data. Public verdicts stay open. That gets its own spec
  under [channels](../channels/intent.md).
- Staff impersonation, the back office, Audit Logs and Admin Portal SSO: [api-platform](../api-platform/spec.md) R20 to R24.
- A signed-in dashboard, and Customer Portal sessions minted per org.
