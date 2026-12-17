# Design: one accounts app for every ringosec app

Intent: [`intent.md`](./intent.md). **Status:** proposed, waiting for Ofri's acceptance.
Builds on the [workos spec](../workos/spec.md) and reuses its `workos()`, `seal`/`unseal`, `session()`,
`canBuy()` and `checkout()`, its secrets and its test users. Where the two specs differ, this one moves the
workos routes to one host. The differences are listed at the end.

---

## Requirements

- **R0 Apps are registered clients, as data.** `accounts/clients.json` holds every app that may use the
  accounts host. Each entry is `{ "id", "name", "origins": [...], "devOrigins": [...] }`. `devOrigins` are
  `http://localhost:<port>` origins, read only on the `dev` env. Adding an app is one entry in this file,
  with no code change. Every allowlist below (R3 redirects, R5 CORS, the `Origin` check on POST) is derived
  from this file, and nothing else lists origins. A test enforces the shape: unique ids, every origin `https:`
  with no path, and no origin claimed by two clients.
- **R1 Sign-in entry.** `GET accounts.ringosec.com/signin?client_id=<id>&return_to=<url>` answers `400`
  when `client_id` is not in `clients.json`. **One sign-in for all apps:** when a valid
  `__Host-ringo_session` already exists, it answers `302` straight to the checked `return_to` and does not
  visit AuthKit. Otherwise it answers `302` to the AuthKit authorize URL with a fresh random `state` and a PKCE `code_challenge` (`S256`). In production it sends
  `provider=GitHubOAuth` and `provider_scopes=read:org` (workos R2). In staging it sends `provider=authkit`,
  where password sign-in is on (workos R7). `state`, `code_verifier` and the checked `return_to` go in a
  sealed `__Host-ringo_auth` cookie that lives 10 minutes.
- **R2 Callback.** `GET /callback` answers `400` and sets no session cookie unless `state` equals the
  one in `__Host-ringo_auth`. It then exchanges `code` + `code_verifier` (workos R3, including the org-admin
  proof when the sign-in came from checkout with `org`). It sets `__Host-ringo_session`, deletes
  `__Host-ringo_auth`, and answers `302` to the stored `return_to`. A user's first callback is their sign-up,
  so there is no separate sign-up path.
- **R3 No open redirect.** `return_to` is kept only when `new URL(return_to)` succeeds and its `origin` is
  one of the requesting client's `origins` (or its `devOrigins`, on `dev`). Any other `return_to`, including
  one owned by a different client, gets `400` and no redirect. If no `return_to` is given, the user goes to
  `https://accounts.ringosec.com/`. The accounts host is itself the client `accounts`.
- **R4 One session cookie.** `__Host-ringo_session` is the workos `ringo_session` with these changes: it
  lives on the accounts host only, and it has `Path=/`, `HttpOnly`, `Secure` and `SameSite=Lax`. It is
  sealed with `WORKOS_COOKIE_PASSWORD`. It is read only by `session()` (JWKS verification, one refresh).
- **R5 Who am I.** `GET /api/me` answers `401` when signed out. Otherwise it answers
  `{ name, githubLogin, orgs: [{ org, plan }], sessions: [{ id, current, createdAt, userAgent }] }`.
  `orgs` are the user's admin memberships in WorkOS orgs, and `org` is each one's `external_id`. `plan` comes
  from the existing Stripe entitlement search. CORS allows, with credentials, only origins registered in
  `clients.json`. A request from any other origin gets no `Access-Control-Allow-Origin` header. This lets
  every registered app show who is signed in.
- **R5a The account belongs to the user, not to an app.** The name, the orgs, billing and the sessions are
  keyed by the WorkOS user only. No route stores, filters or answers anything per client, so two apps always
  see the same `/api/me`. `client_id` decides only where a redirect may land.
- **R6 Profile edit.** `POST /api/profile { name }` updates the WorkOS user's first and last name. Every
  `POST` on the accounts host answers `403` unless `Origin` is registered in `clients.json`.
- **R7 Checkout on the accounts host.** `POST /api/checkout` is the workos `checkout()`, with the same 401
  and 403 rules. It moves to the accounts host. The pricing form on ringosec.com posts there. When the answer
  is 401, the form first sends the person to R1 with `return_to` set to the pricing section.
- **R8 Billing.** `POST /api/portal { org }` answers `403` unless `canBuy(user, org)` is true. Otherwise it
  creates a Stripe billing-portal session for that org's customer and answers `303` to its URL.
- **R9 Sessions.** The profile lists the user's WorkOS sessions. **Sign out other sessions** revokes every
  session except the current one.
- **R10 Sign-out, every app.** `POST /signout { client_id, return_to }` is Origin-checked like R6. It revokes the WorkOS session,
  clears `__Host-ringo_session`, and answers `302` to the checked `return_to`. There is one session, so
  signing out of one app signs the user out of every app. When `/api/me` is `401`,
  ringosec.com's header shows **Sign in**, a link to R1 with `return_to` set to the current page. Otherwise
  it shows the user's name and a **Sign out** form that posts to R10. The profile page has the same
  **Sign out** button.
- **R11 Profile page.** `accounts.ringosec.com/` shows the name (editable), the GitHub login, each org with
  its plan and **Manage billing**, the sessions, and **Sign out**. It is built from the site's interlace
  design-system components. When signed out, it redirects to R1.

## Design

In `ringosec/ringosec`, on `feat/accounts-app`, after the workos work lands:

```
accounts/clients.json     R0: the registered apps. Starts with `site` (ringosec.com, www; dev :8787),
                          `accounts` (accounts.ringosec.com; dev :8788) and `dashboard` (no production
                          origin yet; dev :8789). The dashboard entry is what the check uses as its second app
accounts.mjs              safeReturnTo(client, url), pkce, the cookie strings, and routes R1, R2, R5 to R10. It imports
                          workos(), seal, session, canBuy and checkout from worker.mjs. No dependencies.
accounts.test.mjs         node --test: the clients.json shape (R0), R3 attack strings, the R4 cookie flags, a tampered __Host-ringo_auth
worker.mjs                fetch(): requests to host accounts.ringosec.com go to accounts.mjs. The workos
                          /api/auth/* routes become R1, R2 and R10
wrangler.jsonc            + route accounts.ringosec.com, + env.dev (which turns on devOrigins)
app/account/page.tsx      R11, static, reads /api/me. The accounts host serves it at /
components/account-button.tsx   R10 header control on ringosec.com
scripts/check-accounts.mjs      the check below
test/fixtures.json        `accounts` block (below). It reuses the workos users and the stripe orgs
```

There is no database and no second Worker. On the dev env, both hosts are `wrangler dev` on separate
ports. The header picks its accounts origin with one line: `http://localhost:8788` on `localhost`, else
`https://accounts.ringosec.com`.

The `accounts` block in `test/fixtures.json` (public, no secrets):

```json
"accounts": {
  "signupEmail": "ringosec-check-signup+{run}@example.com",
  "editedName": "Ringo Edited",
  "badReturnTo": ["https://evil.example/", "//evil.example", "https:\\\\evil.example",
                  "https://ringosec.com.evil.example/", "javascript:alert(1)", "http://ringosec.com/"],
  "siteDev": "http://localhost:8787", "accountsDev": "http://localhost:8788",
  "secondAppDev": "http://localhost:8789", "unregisteredDev": "http://localhost:8790"
}
```

Order of work: the workos build → `accounts.test.mjs` failing → `accounts.mjs` R1 to R4 → the check's
sign-up leg passing on staging → R5 to R9 and the profile page → R10 on both hosts → the check fully green →
Ofri deploys (DNS, production redirect URI, secrets).

## Verification

`scripts/check-accounts.mjs` uses Playwright with headless Chromium. That is one new dev dependency. The
script runs the Worker under `wrangler dev` twice, the site on :8787 and accounts on :8788, both on
`env.dev`. It runs against **WorkOS staging** and the **Stripe sandbox**, and kills both in `finally`. It
reads its keys the way `check:signin` does: from `WORKOS_API_KEY`/`WORKOS_COOKIE_PASSWORD`, or else from
keychain `ringosec-workos-staging`. It reads Stripe the way `check:entitlement` does. It refuses a
production key.

1. `node --test accounts.test.mjs` (R0, R3, R4).
2. **Setup.** Creates this run's user through the WorkOS API. The address is `accounts.signupEmail` with
   `{run}` filled in, with `email_verified: true` and a random password made for this run and never stored.
   It finds or creates the workos fixture org and makes the user its admin, the same as the workos check.
3. **Sign-up and redirect back.** Opens the site, sees **Sign in**, and clicks it. It asserts that the
   `302` from R1 carries `state` and `code_challenge_method=S256`. It asserts that `__Host-ringo_auth` is
   `HttpOnly; Secure; SameSite=Lax`. It signs in on the AuthKit staging page with the run's password, which
   is the user's first sign-in. It asserts that the browser is back on exactly the site URL it left and that
   the header shows the user's name.
3a. **One sign-in, two apps (SSO).** The check serves a one-file page on `secondAppDev`, the registered
   `dashboard` client. The page calls `/api/me` with credentials and has a **Sign in** link to R1 with
   `client_id=dashboard`. In the same browser, it opens that page and clicks **Sign in**. It asserts that no
   request goes to AuthKit, that the browser lands back on `secondAppDev`, and that the page shows the same
   name and the same orgs as the site. That proves one account across two different apps.
3b. **Unregistered app refused.** The check serves the same page on `unregisteredDev`, which is in no
   `clients.json` entry. `/signin?client_id=dashboard&return_to=<unregisteredDev>` answers `400`, and so does
   an unknown `client_id`. A `/api/me` request from that origin gets no `Access-Control-Allow-Origin`, so the
   page cannot read the user. A `POST /api/profile` from it gets `403`.
4. **Profile.** Opens accounts `/` and checks the name, the fixture org with plan **Team**, and at least
   one session marked current. It edits the name to `accounts.editedName`, saves and reloads. The new name
   shows, and the WorkOS API returns it too. **Manage billing** lands on a `billing.stripe.com` URL.
5. **Attacks.** Each one must be refused:
   - every `badReturnTo` (R1 and R10 never redirect off the requesting client's origins)
   - `client_id=site` with a `return_to` on `secondAppDev`: `400` (one client cannot redirect into another)
   - `/callback` with a wrong `state`: `400`, and no session cookie is set
   - `POST /api/profile` with `Origin: https://evil.example`: `403`
   - `POST /api/portal` for `stripe.unsubscribedOrg`: `403`
   - the same request from the workos `member` user, signed in with `grant_type=password`: `403`
6. **Sign-out on the site.** Clicks **Sign out** in the site header. The browser is back on the site, the
   header shows **Sign in**, and `/api/me` answers `401`. The `secondAppDev` page shows signed-out too,
   because there is one session for every app. A refresh at WorkOS with the old refresh token fails.
7. **Sign-out on accounts.** Signs in again through R1, then clicks **Sign out** on the profile page. The
   same three things must hold.
8. `finally`: deletes the run's user through the WorkOS API.

It fails today because `scripts/check-accounts.mjs`, `accounts.mjs` and `accounts/clients.json` don't exist.

**Check:** `cd ringosec && npm run check:accounts`

**Not covered:** the real GitHub hop in production R1/R2. That is the same human step the workos spec records
in TESTING.md, plus one `check:live` line: production `/signin` redirects to AuthKit with
`provider=GitHubOAuth` and `code_challenge_method=S256`.

## Differences from the workos spec (to fold in when both are accepted)

| workos spec | here | why |
|---|---|---|
| `/api/auth/signin`, `/callback`, `/signout` on ringosec.com | `/signin`, `/callback`, `/signout` on accounts.ringosec.com | every app signs in on one host |
| `state` nonce only | `state` + PKCE S256 + checked `return_to`, sealed in `__Host-ringo_auth` | the task's security rules |
| `ringo_session`, `Path=/api`, on ringosec.com | `__Host-ringo_session`, `Path=/`, accounts host only | one cookie for every app; host-only |
| `/api/checkout` on ringosec.com | the same `checkout()` on the accounts host | it must see that cookie |
| Customer Portal stays a plain login link | `POST /api/portal`, gated by `canBuy` | the profile page's **Manage billing** |
| no notion of apps | `accounts/clients.json`: each app is one data entry with its origins | many apps, one identity |
| callback `303` to `/?org=…#pricing` | `302` to the checked `return_to` (the pricing URL for checkout) | one rule for every app |

## Rejected alternatives

- **A cookie on `.ringosec.com` shared by every subdomain:** every subdomain could read or overwrite the
  session, including anything we host for a third party later. A host-only cookie plus `/api/me` with strict
  CORS gives each app the same answer.
- **A second Worker `ringosec-accounts`:** it would need a second copy of the workos helpers and secrets.
  One Worker can branch on the host.
- **`SameSite=Strict`:** anyone arriving from the Stripe portal's return link would look signed out on the
  first page. `Lax` plus the `Origin` check on every `POST` closes CSRF.
- **`@workos-inc/node` or `@workos-inc/authkit-nextjs`:** the workos spec chose plain `fetch`. The Next.js
  package also needs a Next server, and the site is a static export.
- **A database (D1/KV) for users or sessions:** WorkOS already stores both, and a copy can only drift.
- **Driving GitHub's sign-in in the check:** that needs a real GitHub account and 2FA. Staging uses password
  sign-in instead, and production's GitHub hop is the manual step above.

## Out of scope

- The MCP connectors' token flow (OAuth for agents). They reuse R1 for the human consent step only.
- The dashboard itself. It adopts R1, R5 and R10 when it exists.
- Enterprise SSO, MFA, and account deletion (done by hand in the WorkOS dashboard until someone asks).
- Anything that sends email from our own address (none exists).

## Ofri's steps (in `~/repos/.decisions/QUEUE.md`, on top of the workos entry)

- Add the redirect URIs `http://localhost:8788/callback` (staging) and `https://accounts.ringosec.com/callback`
  (production) in WorkOS.
- At Deploy, add DNS for `accounts.ringosec.com`. The Worker secrets are the workos ones; there are none new.
