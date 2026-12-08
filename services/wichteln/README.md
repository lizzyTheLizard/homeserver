# Wichteln

A small standalone Next.js app for an anonymous Secret Santa at wichteln.gutschi.site (dev: `http://localhost:3001`, `pnpm dev:wichteln`). It does not use the portal's OIDC login and keeps its data in `wichteln_*` tables of the shared database, with its own migrations in `db/` (same rules as in the [web README](../web/README.md#database-and-migrations)).

## How it works

1. The **admin** signs in on the start page with `ADMIN_USER` / `ADMIN_PASSWORD` and creates groups. Every group gets an invite link. The admin can also copy the link, remove participants in phase 1, assign or clear a group owner, reset the password of any account (the generated password is shown once and must be changed at the next sign-in) and delete groups.
2. Participants register through a group's invite link with a name and a self-chosen password (8 to 200 characters). One account works for all of a person's groups: signing in on the start page shows their groups, and signing in on another group's invite page joins that group. Passwords are stored as scrypt hashes. Signed-in participants can also create groups and then manage them as owner (invite link, participants, start of phase 2, deletion).
3. **Phase 1:** participants enter their wish (title and description) and may change it until phase 2 starts. The admin and the owner only see _who_ has entered a wish.
4. Once all wishes are in (at least two participants), the admin or the owner starts **phase 2**.
5. Participants see the unclaimed wishes of the others, without sender, and pick one. Their own wish is never offered, and only wishes are shown after which everyone left can still get someone else's wish, so nobody ends up with their own. The admin and the owner only see _who_ has chosen.

## Configuration

All values are mandatory; the app fails closed instead of using defaults and `GET /api/health` answers `503`.

| Variable                        | Purpose                              |
| ------------------------------- | ------------------------------------ |
| `DB_CONNECTION_STRING`          | Shared PostgreSQL database           |
| `SESSION_SECRET`                | Secret that signs the session cookie |
| `ADMIN_USER` / `ADMIN_PASSWORD` | Admin user name and password         |

In production these arrive as `WICHTELN_SESSION_SECRET`, `WICHTELN_ADMIN_USER` and `WICHTELN_ADMIN_PASSWORD` from `infrastructure/.env` (mapped in `docker-compose.yml`); in development they are the unprefixed names in `services/.env`. The behavior is specified in [`openspec/specs/wichteln`](../../openspec/specs/wichteln/spec.md).
