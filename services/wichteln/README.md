# Wichteln

A small standalone Next.js app for an anonymous Secret Santa at wichteln.gutschi.site (dev: `http://localhost:3001`, `pnpm dev:wichteln`). It does not use the portal's OIDC login and keeps its data in `wichteln_*` tables of the shared database, with its own migrations in `db/` (same rules as in the [web README](../web/README.md#database-and-migrations)).

## How it works

1. The **admin** signs in on the start page with `ADMIN_USER` / `ADMIN_PASSWORD`, creates a group and enters the participants' names. A password is generated for each person ("copy all credentials" hands them out). Participants can also register through the group's invite link with a name and password that only work in that group; passwords are stored as scrypt hashes and the admin can reset them.
2. **Phase 1:** participants sign in and enter their wish (title and description) and may change it until phase 2 starts. The admin only sees _who_ has entered a wish.
3. Once all wishes are in, the admin starts **phase 2**.
4. Participants see the unclaimed wishes of the others, without sender, and pick one. Their own wish is never offered, and only wishes are shown after which everyone left can still get someone else's wish, so nobody ends up with their own. The admin only sees _who_ has chosen.

## Configuration

All values are mandatory; the app fails closed instead of using defaults and `GET /api/health` answers `503`.

| Variable                        | Purpose                               |
| ------------------------------- | ------------------------------------- |
| `DB_CONNECTION_STRING`          | Shared PostgreSQL database            |
| `SESSION_SECRET`                | Cookie secret, at least 32 characters |
| `ADMIN_USER` / `ADMIN_PASSWORD` | Admin credentials                     |

In production these arrive as `WICHTELN_SESSION_SECRET`, `WICHTELN_ADMIN_USER` and `WICHTELN_ADMIN_PASSWORD` from `infrastructure/.env` (mapped in `docker-compose.yml`); in development they are the unprefixed names in `services/.env`. The behavior is specified in [`openspec/specs/wichteln`](../../openspec/specs/wichteln/spec.md).
