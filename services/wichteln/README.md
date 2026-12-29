# Wichteln

A small standalone Next.js app for an anonymous Secret Santa at wichteln.gutschi.site (dev: `http://localhost:3001`, `pnpm dev:wichteln`). It signs users in through VoidAuth (OIDC client `wichteln`, not the portal's login) and keeps its data in `wichteln_*` tables of the shared database, with its own migrations in `db/` (same rules as in the [web README](../web/README.md#database-and-migrations)).

## How it works

1. Everybody signs in at **VoidAuth** (`https://auth.gutschi.site`): "Anmelden oder registrieren" starts the OIDC flow. Visitors can register themselves there with username, e-mail address and password (no approval; the e-mail address is verified by mail) and reset a forgotten password by mail. Wichteln creates an account at the first sign-in from the token's `sub`, `preferred_username` and `email` and updates both at every sign-in; it stores no passwords.
2. The **admin** is a member of the VoidAuth group `wichteln-admin`. The admin creates groups, copies a group's invite link, removes participants in phase 1, assigns or clears a group owner, sees all accounts (username, e-mail, groups) and deletes groups. Participants join through a group's invite link; one account works for all of a person's groups. Signed-in participants can also create groups and manage them as owner (invite link, participants, start of phase 2, deletion). Accounts from before VoidAuth are kept as _legacy_ accounts (marked in the account list) but nobody can sign in to them; they are never matched by name.
3. **Phase 1:** participants enter their wish (title and description) and may change it until phase 2 starts. The admin and the owner only see _who_ has entered a wish.
4. Once all wishes are in (at least two participants), the admin or the owner starts **phase 2**.
5. Participants see the unclaimed wishes of the others, without sender, and pick one. Their own wish is never offered, and only wishes are shown after which everyone left can still get someone else's wish, so nobody ends up with their own. The admin and the owner only see _who_ has chosen.

## Configuration

All values are mandatory; the app fails closed instead of using defaults and `GET /api/health` answers `503`.

| Variable               | Purpose                                                       |
| ---------------------- | ------------------------------------------------------------- |
| `DB_CONNECTION_STRING` | Shared PostgreSQL database                                    |
| `SESSION_SECRET`       | Secret that signs the session cookie                          |
| `APP_URL`              | Public address of Wichteln (callback `APP_URL/auth/callback`) |
| `OIDC_ISSUER`          | VoidAuth issuer, `https://auth.gutschi.site/oidc`             |
| `OIDC_CLIENT_ID`       | `wichteln`                                                    |
| `OIDC_CLIENT_SECRET`   | Secret of the client, declared in VoidAuth's environment      |

In production these arrive from `infrastructure/docker-compose.yml` (`WICHTELN_SESSION_SECRET` and `WICHTELN_OIDC_CLIENT_SECRET` from `infrastructure/.env`); in development they are the same names in `services/.env`, with `APP_URL=http://localhost:3001` (allowed redirect address of the client). The behavior is specified in [`openspec/specs/wichteln`](../../openspec/specs/wichteln/spec.md).
