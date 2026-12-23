# Proposal

## Why

Sign-in is spread over four mechanisms: Entra for the web application, name and password accounts in Wichteln, Caddy basic auth with shared `ADMIN_PASSWORD`/`DEV_PASSWORD` for the internal tools, and a separate password for opencode. Casdoor is deployed but used by nobody. One identity provider with real users, groups and self-service replaces all of them and removes the shared passwords from `.env`.

## What Changes

- Replace the unused Casdoor service `auth` with **VoidAuth** at `https://auth.gutschi.site`, one instance for dev and prod, using the production Postgres in its own schema `voidauth` (VoidAuth has no table prefix setting; a schema is the closest equivalent). The nightly backup keeps covering it.
- Declare all OIDC clients (`web`, `wichteln`) through `OIDC_<client-id>_*` environment variables of the VoidAuth container. Users, groups and ProxyAuth domains are managed once in VoidAuth's admin UI (VoidAuth cannot declare them by env).
- **Web:** sign in through VoidAuth instead of Entra. Only users in the group `web`, granted manually by an administrator, may sign in. Mail, tasks and OneDrive keep using the Microsoft Graph app registration (Entra).
- **Wichteln:** sign in through VoidAuth. Self-registration (username, email, password) without approval and the password reset happen in VoidAuth; username and email reach Wichteln in the token. The Wichteln password login, registration, password change, password reset and `ADMIN_USER`/`ADMIN_PASSWORD` are removed; administrators are members of the group `wichteln-admin`.
- **Reverse proxy:** remove Caddy. nginx authenticates the log viewer, database viewer, code server, Storybook and opencode with `auth_request` against VoidAuth; the group `admin` may open the admin tools, the group `dev` the dev tools.
- **opencode:** protected by the same nginx gate (group `dev`); its own server password is removed. Non-browser clients can use basic auth with their VoidAuth credentials.
- Remove `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `DEV_USERNAME`, `DEV_PASSWORD`, `WICHTELN_ADMIN_*` from the environment and add the VoidAuth secrets and Brevo SMTP settings for its verification and reset mails.
- **BREAKING:** existing Wichteln passwords stop working; participants register again at VoidAuth (existing accounts are kept but not linked, see design). Existing web users need an account in VoidAuth with the same e-mail address, because data is owned by the e-mail.

## Capabilities

### New Capabilities

None; the behaviour fits the existing capabilities.

### Modified Capabilities

- `infrastructure/app`: VoidAuth replaces Casdoor, schema `voidauth` in the shared database, declared OIDC clients, self-registration and mail settings; Wichteln settings change.
- `infrastructure/reverse-proxy`: no auth proxy and no basic auth; group-gated internal tools through VoidAuth; opencode gated; `auth` host serves VoidAuth.
- `infrastructure/deployment`: service list, published ports, start order, health checks and secrets without Caddy and the shared passwords.
- `web`: sign-in through VoidAuth, required group `web`.
- `wichteln`: sign-in and self-registration through VoidAuth, administrator by group, password features removed.
- `dev-machine`: opencode no longer has its own password.
- `backup`: the dump explicitly covers all schemas, including VoidAuth's.

## Impact

- `infrastructure/` (compose, nginx, env.example, manual, README), deletion of `infrastructure/caddy/`.
- `services/web` (OIDC login, config, README, tests), `services/wichteln` (login, session, accounts migration, config, pages, tests, README).
- `services/dev-machine` (supervisord, README), `.github/workflows` (stack start with placeholder env), `services/.env` handling for development.
- New dependency: VoidAuth image `voidauth/voidauth`, SMTP via Brevo.
