# Design: one accounts app for every ringosec app

Intent: [`intent.md`](./intent.md). **Status:** proposed, waiting for Ofri's acceptance.
Provider: WorkOS AuthKit, pending the [workos](../workos/intent.md) intent.

---

## Requirements

- **R1 Sign-in entry.** `GET /signin?return_to=<url>` answers `302` to the AuthKit authorize URL
  (`api.workos.com/user_management/authorize`, `provider=authkit`) with a fresh random `state` and a PKCE
  `code_challenge` (`S256`). `state`, `code_verifier` and the checked `return_to` go into an encrypted
  `__Host-ringo_auth` cookie that lives 10 minutes.
- **R2 Callback.** `GET /callback` refuses (`400`, no session cookie) unless `state` equals the one in
  `__Host-ringo_auth`. It then exchanges `code` + `code_verifier` at `/user_management/authenticate`,
  sets `__Host-ringo_session`, deletes `__Host-ringo_auth`, and answers `302` to the stored `return_to`.
  A user's first callback is their sign-up: AuthKit owns the sign-up form, so our side has no separate path.
- **R3 No open redirect.** `return_to` is kept only if `new URL(return_to)` succeeds, its protocol is `https:`
  (or `http:` for `localhost` in the `dev` env only), and its `origin` is in `ALLOWED_ORIGINS`:
  `https://ringosec.com`, `https://www.ringosec.com`, `https://accounts.ringosec.com`.
  Anything else, or no `return_to`, becomes `https://accounts.ringosec.com/`.
- **R4 Cookies.** Both cookies are `HttpOnly; Secure; SameSite=Lax; Path=/`, host-only (`__Host-`), and
  AES-GCM encrypted with `COOKIE_KEY` (Web Crypto). The session cookie holds the WorkOS access and refresh
  tokens; an expired access token is refreshed once per request, and a failed refresh clears the cookie.
- **R5 Who am I.** `GET /api/me` answers `401` when signed out, else
  `{ name, email, github: { login, orgs: [{ org, plan, repos }] }, sessions: [{ id, current, createdAt, userAgent }] }`.
  `plan` comes from the existing Stripe entitlement search (`metadata.github_org`). CORS allows only
  `ALLOWED_ORIGINS`, with credentials, so ringosec.com can show who is signed in.
- **R6 Profile edit.** `POST /api/profile { name }` updates the WorkOS user's first and last name. Every
  `POST` checks that `Origin` is in `ALLOWED_ORIGINS`, else `403`.
- **R7 GitHub link.** `GET /link/github` runs R1/R2 with `provider=GitHubOAuth` and `provider_scopes=read:org`.
  On the callback the GitHub token is used once to read `/user` and `/user/orgs`; the login and org list are
  saved in the WorkOS user's `metadata` (`github_login`, `github_orgs`) and the token is dropped.
- **R8 Billing.** `POST /api/portal { org }` answers `403` unless `org` is in the user's `github_orgs`; else
  it creates a Stripe portal session for that org's customer and answers `303` to its URL.
- **R9 Sessions.** The profile lists the user's WorkOS sessions; **Sign out other sessions** revokes all but
  the current one.
- **R10 Sign-out, every app.** `POST /signout` (Origin-checked like R6) revokes the WorkOS session, clears
  `__Host-ringo_session`, and answers `302` to the checked `return_to`. ringosec.com's header shows **Sign in**
  (a link to R1 with `return_to` = the current page) when `/api/me` is `401`, else the user's name and a
  **Sign out** form that posts to R10. The profile page has the same **Sign out** button.
- **R11 Profile page.** `accounts.ringosec.com/` shows name (editable), GitHub login and orgs (or **Link
  GitHub**), each org's plan with **Manage billing**, sessions, and **Sign out**, built from the site's
  interlace design-system components. Signed out, it redirects to R1.

## Design

In `ringosec/ringosec` (the site's repo), on `feat/accounts-app`:

```
accounts/lib.mjs          safeReturnTo, seal/unseal (AES-GCM), pkce, cookie strings. No dependencies.
accounts/lib.test.mjs     node --test: R3 attack strings, R4 seal round trip and tamper, cookie flags
accounts/worker.mjs       routes R1, R2, R5 to R10; WorkOS through @workos-inc/node; Stripe through the
                          site worker's existing fetch helpers (entitlement() gains the customer id)
wrangler.accounts.jsonc   worker `ringosec-accounts`, assets ./out (same build as the site),
                          route accounts.ringosec.com, `env.dev` for localhost
app/account/page.tsx      R11, static, reads /api/me
components/account-button.tsx   R10 header control on ringosec.com
scripts/check-accounts.mjs      the check below
test/fixtures.json        new `accounts` block (below)
```

No database: WorkOS holds users, sessions and the GitHub metadata; Stripe holds plans; the browser holds
only the encrypted session cookie. `COOKIE_KEY` and `WORKOS_API_KEY` are Worker secrets; `WORKOS_CLIENT_ID`
is a plain var.

The header's accounts origin is one line: `http://localhost:8788` on `localhost`, else
`https://accounts.ringosec.com`. ringosec.com/account answers `301` to `accounts.ringosec.com`.

Fixtures (public, no secrets):

```json
"accounts": {
  "userEmail": "ringosec-check+{run}@example.com",
  "firstName": "Ringo", "lastName": "Check", "editedFirstName": "Ringo Edited",
  "githubLogin": "ringosec-check",
  "badReturnTo": ["https://evil.example/", "//evil.example", "https:\\\\evil.example",
                  "https://ringosec.com.evil.example/", "javascript:alert(1)", "http://ringosec.com/"],
  "siteDev": "http://localhost:8787", "accountsDev": "http://localhost:8788"
}
```

Order: `lib.mjs` and its failing tests → worker R1–R4 → the check's sign-in leg passing on WorkOS staging →
R5–R9 and the profile page → R10 on both apps → check fully green → Ofri deploys (DNS, secrets, WorkOS
production redirect URI).

## Verification

`scripts/check-accounts.mjs` (Playwright, headless Chromium; one new dev dependency) runs both workers with
`wrangler dev` (site on :8787, accounts on :8788, `env.dev`) against **WorkOS staging** and the **Stripe
sandbox**, and kills them in `finally`. It refuses to start unless `WORKOS_API_KEY` starts with `sk_test_`.

1. `node --test accounts/` (R3, R4).
2. Creates this run's user through the WorkOS API: `fixtures.accounts.userEmail` with `{run}` filled in,
   `email_verified: true`, a random password made for this run only, and `metadata` set to
   `github_login` = `fixtures.accounts.githubLogin`, `github_orgs` = `fixtures.stripe.subscribedOrg`
   (a linked GitHub account, without driving GitHub's own sign-in).
3. **Sign-up and redirect back.** Opens the site, sees **Sign in**, clicks it. Asserts the `302` from R1 carries
   `state` and `code_challenge_method=S256` and that `__Host-ringo_auth` is `HttpOnly; Secure; SameSite=Lax`.
   Signs in on the AuthKit hosted page, then asserts the browser is back on exactly the site URL it left and
   the header shows the user's name.
4. **Profile.** Opens accounts `/`: name, GitHub login, the org with plan **Team**, at least one session marked
   current. Edits the name, saves, reloads: the new name shows, and the WorkOS API returns it too.
   **Manage billing** lands on a `billing.stripe.com` URL.
5. **Attacks**, each must be refused: every `badReturnTo` (R1 and R10 never redirect off the allowlist);
   `/callback` with a wrong `state` (`400`, no session cookie); `POST /api/profile` with `Origin: https://evil.example`
   (`403`); `POST /api/portal` for `fixtures.stripe.unsubscribedOrg` (`403`).
6. **Sign-out on the site.** Clicks **Sign out** in the site header: back on the site, header shows **Sign in**,
   `/api/me` is `401`, and refreshing the old refresh token at WorkOS fails.
7. **Sign-out on accounts.** Signs in again through R1, clicks **Sign out** on the profile page: same three asserts.
8. `finally`: deletes the run's user through the WorkOS API.

It fails today because `scripts/check-accounts.mjs` and the worker don't exist.

**Check:** `cd ringosec && npm run check:accounts`

## Rejected alternatives

- **A cookie on `.ringosec.com` shared by every subdomain:** every subdomain, including anything we host for a
  third party later, could read or overwrite the session. A host-only cookie plus `/api/me` with strict CORS
  gives apps the same answer.
- **`SameSite=Strict`:** people arriving from a Stripe portal return link or any outside link would look
  signed out on the first page. `Lax` plus the `Origin` check on every `POST` closes CSRF.
- **AuthKit's Next.js package (`@workos-inc/authkit-nextjs`):** needs a Next server; the site is a static export
  on a Worker.
- **A database (D1/KV) for users or sessions:** WorkOS already stores both; a copy can only drift.
- **A separate repo or a second Next app for accounts:** two copies of the design system and build. One build,
  two workers.
- **Hand-written WorkOS HTTP calls:** packages first; `@workos-inc/node` runs on Workers. Fall back to `fetch`
  for the few endpoints only if it doesn't.

## Out of scope

- MCP connectors' token flow (OAuth for agents); they reuse R1 for the human consent step only.
- The dashboard itself; it adopts R1, R5 and R10 when it exists.
- Enterprise SSO, MFA, organizations in WorkOS. AuthKit can turn these on later without changing our routes.
- Account deletion and GitHub unlinking (WorkOS dashboard by hand until asked for).
- Anything that sends email from our own address (none exists).

## Ofri's steps (queued in `~/repos/.decisions/QUEUE.md`)

- Create the WorkOS account and its staging environment; add redirect URIs `http://localhost:8788/callback`
  (staging) and `https://accounts.ringosec.com/callback` (production); store the staging key in the keychain as
  `ringosec-workos-staging` and as repo secret `WORKOS_STAGING_KEY`.
- Add a GitHub OAuth connection in WorkOS (`read:org`).
- Add DNS for `accounts.ringosec.com` and the Worker secrets at deploy.
