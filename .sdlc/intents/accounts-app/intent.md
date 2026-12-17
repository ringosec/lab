# Intent: one accounts app for every ringosec app

**Status:** proposed · **Opened:** 2026-12-17 · **Owner:** `@ofri-peretz`
**Builds on:** [workos](../workos/intent.md) (WorkOS AuthKit, GitHub-only sign-in in production, sealed
session cookie, `canBuy`). This intent adds the one host every app signs in through, a safe `return_to`,
the profile page and sign-out everywhere. It reuses the workos helpers, secrets and test users.

## What is wanted
**Goal (Ofri):** RingoSec is ready to run many applications on one identity. Each app registers as a
client: an id, its allowed `return_to` origins and a name, kept as data in one file. Adding an app is one
entry and needs no code change. The profile, the orgs and billing belong to the user, never to one app.

`accounts.ringosec.com` is the one place a person signs up, signs in and signs out of Ringo Security.
Any ringosec app (ringosec.com, a future dashboard, the MCP connectors' web consent step) sends the user to
`https://accounts.ringosec.com/signin?return_to=<url>`, and the user comes back to that URL signed in.
One profile page shows their name (editable), their GitHub login and the orgs they administer here, the plan
of each org (Team or free) with a **Manage billing** button that opens that org's Stripe customer portal,
their active sessions, and **Sign out**.

## Why now
The workos intent adds sign-in for checkout on ringosec.com. The dashboard and the connectors will need the
same sign-in next. If each app gets its own `/api/auth/*`, each gets its own cookie, its own redirect handling
and its own sign-out. One host, planned before the first app builds sign-in, means one copy of each.

## Affected users and systems
- Everyone who pays for or uses ringosec past the free public-repo scan.
- The existing `ringosec` Worker gains the route `accounts.ringosec.com` and answers there with the accounts
  routes. It is the same repo, build, design system and helpers. There is no second Worker.
- ringosec.com gets a **Sign in** / **Sign out** control in its header. The pricing form posts checkout to
  the accounts host, so checkout sees the one session cookie.
- WorkOS AuthKit (users, sessions, orgs). Stripe (unchanged: still the record of entitlement). GitHub (sign-in).

## Constraints
- **Highly simple.** No database. Plain `fetch` and WebCrypto, as in the workos spec. Interlace design
  system for the page.
- **No open redirect.** `return_to` must parse as an absolute `https:` URL whose origin is on a fixed
  allowlist: the origins the requesting client registered. Anything else is refused.
- **PKCE (S256) and `state` on every redirect** to the provider, checked on the way back.
- **Cookies are `HttpOnly; Secure; SameSite=Lax`**, host-only (`__Host-` prefix), and sealed.
- **Sign-out works from every app** and is covered by the check: after it, the app shows signed-out and the
  WorkOS session is revoked.
- No email address of ours anywhere (none exists yet). Never the employer's name.
- WorkOS setup, DNS and secrets are Ofri's steps (the workos QUEUE entry plus two accounts lines).

## Success criteria
- One command drives sign-up → redirect back to ringosec.com → profile name edit → sign-out against WorkOS
  staging, using test users from `ringosec/test/fixtures.json`, and exits non-zero on any failure.
- The same command attacks each security rule above (bad `return_to`, wrong `state`, cross-origin POST, portal
  for an org the user doesn't administer) and sees each one refused.
- The same command proves two different registered apps share one sign-in (signing in on one signs the
  user in on the other with no second provider visit, and both show the same account), and that an
  unregistered origin is refused.
- `ringosec/TESTING.md` lists the command, its environment and its secrets.

## Open questions
- **Does checkout move to the accounts host?** Default: yes. The pricing form posts to
  `accounts.ringosec.com/api/checkout`. `checkout()` from the workos spec doesn't change, only its host.
  The other option is a cookie shared across subdomains, which is rejected in the spec.
- **How do test users sign up without an inbox?** Default: the workos spec's way. Staging has password
  sign-in on, and users are created through the API with `email_verified: true` on `example.com`. Each run
  creates one fresh user, which is its sign-up, and deletes it at the end.
- **Which repo?** Default: `ringosec/ringosec` (one repo per family; reuses the site's design system and build).
