# Intent: one accounts app for every ringosec app

**Status:** proposed · **Opened:** 2026-12-17 · **Owner:** `@ofri-peretz`
**Depends on:** [workos](../workos/intent.md) (identity provider). That intent isn't written yet, so this one
assumes WorkOS AuthKit. If the workos intent picks something else, only the provider calls in the spec change.

## What is wanted
`accounts.ringosec.com` is the one place a person signs up, signs in and signs out of Ringo Security.
Any ringosec app (ringosec.com, a future dashboard, the MCP connectors' web consent step) sends the user to
`https://accounts.ringosec.com/signin?return_to=<url>`, and the user comes back to that URL signed in.
One profile page shows their name (editable), their linked GitHub account and orgs, the plan of each org
(Team or free) with a **Manage billing** button that opens the Stripe customer portal, their active sessions,
and **Sign out**.

## Why now
Checkout already ties a subscription to a GitHub org (`metadata.github_org`), but nothing ties a *person* to
that org. Without that, anyone can open the portal for any org through the emailed login link, and the
dashboard and connectors have no way to know who is asking. WorkOS is being planned for identity right now
(`workos-ringosec`), so the accounts app should be designed on top of it before each app builds its own sign-in.

## Affected users and systems
- Everyone who pays for or uses ringosec past the free public-repo scan.
- New Cloudflare Worker `ringosec-accounts` on `accounts.ringosec.com`, built from the `ringosec/ringosec`
  repo (the site's repo, so it reuses the site's interlace design-system components and build).
- ringosec.com gets a **Sign in** / **Sign out** control in its header. Nothing else in it changes.
- WorkOS AuthKit (identity, sessions). Stripe (unchanged: still the record of entitlement). GitHub (orgs).

## Constraints
- **Highly simple.** No database: WorkOS holds the user and sessions, Stripe holds plans, GitHub holds orgs.
  No new paid service. Packages before code; the interlace design system for the UI.
- **No open redirect.** `return_to` must parse as an absolute `https:` URL whose origin is on a fixed
  allowlist of ringosec origins. Anything else lands on the profile page.
- **PKCE (S256) and `state` on every redirect** to the provider, checked on the way back.
- **Cookies are `HttpOnly; Secure; SameSite=Lax`**, host-only (`__Host-` prefix), and encrypted.
- **Sign-out works from every app** and is covered by the check: after it, the app shows signed-out and the
  provider session is revoked.
- No email address of ours anywhere (none exists yet). Never the employer's name.
- Creating the WorkOS account, its keys and the DNS record are Ofri's steps.

## Success criteria
- One command drives sign-up → redirect back to ringosec.com → profile name edit → sign-out against WorkOS
  staging, using test users from `ringosec/test/fixtures.json`, and exits non-zero on any failure.
- The same command proves each security must above by attacking it (bad `return_to`, wrong `state`,
  missing `code_verifier`, cross-origin POST) and seeing it refused.
- `ringosec/TESTING.md` lists the command, its environment and its secret.

## Open questions
- **Does the workos intent pick AuthKit?** Default: yes (third-parties.md already lists WorkOS as planned).
- **How do test users sign up without an inbox?** Default: the check creates each run's user through the
  WorkOS API with `email_verified: true` on a reserved `example.com` address, signs in through the real
  hosted page, and deletes the user at the end. The hosted *sign-up* form is checked by hand once we have
  an address.
- **Which repo?** Default: `ringosec/ringosec` (one repo per family; reuses the site's DS and build).
