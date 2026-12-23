# Design

## Context

- Today: the web app logs in through `openid-client` against Entra (`services/web/app/shared/auth/auth.ts`, config `CLIENT_ID`/`CLIENT_SECRET`/`LOGIN_ISSUER`); Wichteln has its own accounts (`wichteln_accounts` with a password hash), a signed cookie (`lib/session.ts`) and an admin from `ADMIN_USER`/`ADMIN_PASSWORD`; nginx forwards the internal tools to Caddy, which does basic auth with `ADMIN_PASSWORD`/`DEV_PASSWORD`; opencode has its own basic auth (`OPENCODE_SERVER_PASSWORD`). Casdoor runs as `auth` but no application uses it.
- VoidAuth facts that shape the design (from its documentation): OIDC provider, ProxyAuth with an nginx endpoint `/api/authz/auth-request`, self-registration (`SIGNUP`, `SIGNUP_REQUIRES_APPROVAL`), invitations, groups, e-mail verification and reset over SMTP. OIDC clients can be declared with `OIDC_<client-id>_*` env variables (client ids without `_`). **Users, groups and ProxyAuth domains cannot be declared by env**, they live in the database and are managed in the admin UI. There is **no table prefix or schema setting**, only `DB_HOST/PORT/USER/PASSWORD/NAME`. ProxyAuth domains match host (with port) and path, most specific first; a domain without group is open to every signed-in user.
- The hostname `auth.gutschi.site` already has DNS and a certificate.

## Goals / Non-Goals

**Goals:**

- One VoidAuth instance for dev and prod, configured by env except for what VoidAuth cannot declare.
- No shared passwords in `.env`; access by group.

**Non-Goals:**

- Moving mail, tasks or OneDrive access from Entra to VoidAuth.
- LDAP, passkeys-only accounts, or automating VoidAuth's admin UI.
- Migrating old Wichteln passwords or merging old accounts into VoidAuth users.

## Decisions

### VoidAuth in the shared database, own schema

Idempotent SQL in the script `infrastructure/voidauth-init.sh`, referenced in the manual and run **by hand once before the first start** (no container; the pull-request workflow runs the same script), against `postgresprod`: create role `voidauth` (password `VOIDAUTH_DB_PASSWORD`) if missing, create schema `voidauth` owned by it and `ALTER ROLE voidauth SET search_path = voidauth`. VoidAuth connects as `voidauth` to database `homeserver`, so its tables and the knex migration tables land in the schema. Without this step `auth` cannot connect and stays unhealthy. The postgres init directory is not usable because the production database already exists.
Alternatives: separate database (clean, but the user chose the schema), table prefix (not supported by VoidAuth).
The backup's `pg_dump` has no schema filter, so the schema is included; a task verifies this and the spec states it. Risk: VoidAuth might need objects outside its schema (extensions); the first task starts it against the dev database to prove the approach before anything else is built.

### Groups and who gets what

| Group            | Used for                                                                  |
| ---------------- | ------------------------------------------------------------------------- |
| `admin`          | ProxyAuth: log viewer, database viewer                                    |
| `dev`            | ProxyAuth: code server, Storybook, opencode                               |
| `web`            | OIDC client `web` (CLIENT_GROUPS) and a check of the `groups` claim       |
| `wichteln-admin` | Wichteln administrator (claim `groups`)                                   |

VoidAuth's own admin group (`auth_admins`) is independent. Self-registered users are in no group, so they only pass the `wichteln` client (no group restriction). Both `web` checks exist on purpose: VoidAuth refuses the sign-in, and the app also verifies the claim so a misconfigured client cannot let everybody in.

### OIDC clients by env

On the `auth` service: `OIDC_web_*` and `OIDC_wichteln_*` (secret, redirect URLs for prod, the `dev.gutschi.site` development address and `http://localhost:3000|3001`, post-logout URLs, auth method, groups). One client per application serves dev and prod; the development secret is the same and comes from `services/.env`. Secrets are `WEB_OIDC_CLIENT_SECRET` and `WICHTELN_OIDC_CLIENT_SECRET` in `.env`; the applications get the same values as `CLIENT_SECRET` (web) and `OIDC_CLIENT_SECRET` (Wichteln).

### Web

Keep `openid-client`, change scope to `openid profile email groups`, drop `prompt=select_account` (not meaningful for VoidAuth), take the name from `name`/`preferred_username` instead of `given_name`, require `email` and the group `web` in the claims. The environment variable names (`CLIENT_ID`, `CLIENT_SECRET`, `LOGIN_ISSUER`) stay, so only values change. Ownership of data is by e-mail; administrators must create VoidAuth users with the e-mail address used in Entra (invited users get it verified automatically). `ADMIN_EMAIL` keeps deciding the admin application. Microsoft Graph settings are untouched.

### Wichteln

- Add an OIDC login (authorization code + PKCE with `openid-client`, new env `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`); keep the signed cookie and `SESSION_SECRET`, remove `ADMIN_USER`/`ADMIN_PASSWORD`, `password.ts` and the password pages and actions (`registration.ts`, change/reset flows).
- Username and e-mail are read from the ID token and, if VoidAuth only provides them there, from the userinfo endpoint with the access token; both are required.
- Migration `005_oidc_accounts.sql`: add `subject` (unique, the OIDC `sub`), `email`, `legacy boolean default false`; mark all existing accounts `legacy`, drop `password_hash` and `must_change_password`; replace the unique name index by one over non-legacy accounts. Existing groups, memberships, wishes and selections stay, but legacy accounts have no `subject` and nobody can sign in to them (**deliberate deviation** from "link by name where possible": with open self-registration a stranger could pick an old participant's name and inherit their wishes; the spec forbids it). The account list shows legacy accounts marked as such so the administrator can remove them from groups.
- The session payload keeps `accountId`; the administrator flag is derived from the `groups` claim at sign-in (cookie lifetime 60 days, group removal applies at next sign-in).
- The invite page offers sign-in / register buttons that start the OIDC flow with the invite path as return target (reusing `continuePath` validation); VoidAuth's register link is opened with the same return flow. Self-registration and reset are VoidAuth pages, so Wichteln implements none of them.

### Reverse proxy without Caddy

nginx gets the snippets from the VoidAuth guide (`proxy.conf`, `auth-location.conf`, `proxy-auth.conf`) mounted under `/etc/nginx/snippets`, the `auth.gutschi.site` server forwards to `auth:3000` with the `X-Forwarded-*` headers set explicitly (VoidAuth trusts them, so `TRUSTED_PROXIES` is limited to the nginx container's network and nginx overwrites client-supplied values). The five protected servers (`logs:443`, `www:8443`, `dev:8443`, `dev:8444`, `dev:8445`) use `auth_request` and `proxy_pass` directly to `dozzle:8080`, `pgwebprod:8081`, `dev-machine:8080|4096|6006`. The `/health` location on port 80 stays (the healthcheck of nginx uses it, the Caddy health check disappears). `SESSION_DOMAIN=gutschi.site` shares the sign-in over all subdomains and ports.
ProxyAuth domains created once in the admin UI (documented in the manual): `logs.gutschi.site/*` and `www.gutschi.site:8443/*` → `admin`; `dev.gutschi.site:8443/*`, `dev.gutschi.site:8444/*`, `dev.gutschi.site:8445/*` → `dev`. A wildcard domain `*/*` with group `admin` is added as a fail-safe so a forgotten host is not open to every user. The `dev.gutschi.site:443` development app stays public as today.

### opencode

`OPENCODE_SERVER_PASSWORD` is removed from the dev-machine; port 4096 is unpublished and only nginx (and the other containers on the compose network) can reach it. VoidAuth ProxyAuth also accepts basic auth with a user's credentials, which keeps non-browser clients (`opencode attach`, apps) working. Long-lived SSE/WebSocket requests are only checked on connect. A task verifies this against the real instance; if the gate cannot be made to work for opencode, port 8444 stays unchanged and this is reported rather than weakened silently.

### Mail

`SMTP_FROM=${MAIL_FROM}`; host and port are configurable (`VOIDAUTH_SMTP_HOST`, `VOIDAUTH_SMTP_PORT`, example values for Brevo in `env.example`) as are the credentials `VOIDAUTH_SMTP_USER`/`VOIDAUTH_SMTP_PASS` (Brevo SMTP key, which differs from the existing API key). `SIGNUP=true`, `SIGNUP_REQUIRES_APPROVAL=false`, `EMAIL_VERIFICATION=true`. `APP_URL=https://auth.gutschi.site`, `STORAGE_KEY` from `.env`.

### Removals

Delete `infrastructure/caddy/`, the `caddy` service, the `auth` Casdoor service definition (replaced), all `*_PASSWORD`/`*_USERNAME` basic-auth variables from `env.example`, compose and the manual, and the Wichteln admin variables. Old Casdoor tables `auth_*` are left in the database and dropped by hand (manual note) once VoidAuth runs.

## Risks / Trade-offs

- [VoidAuth does not run correctly with a role-bound schema] → Prove it first on the dev database (task 1); fall back to a separate database `voidauth`, which only changes `DB_NAME` and the init SQL.
- [Users, groups and ProxyAuth domains are not in git] → Manual one-time setup is documented step by step; the `*/*` admin wildcard fails closed; the backup carries the configuration.
- [Lock-out: VoidAuth down means no access to log viewer, code server and opencode] → Keep SSH (key based, unchanged) as the recovery path; documented in the manual.
- [Initial VoidAuth admin is created at first start and its reset link is only in the logs] → Documented; the first user must be given the groups `admin`, `dev`, `web`, `wichteln-admin` right away.
- [ID token may not contain username/e-mail for the code flow] → Wichteln falls back to the userinfo endpoint; covered by a test with a token that lacks the claims.
- [Open self-registration] → Mail verification, VoidAuth's rate limit; self-registered users have no group and only reach Wichteln.
- [Existing web users need matching e-mail] → Documented in the manual; mismatch means an empty account, nothing is lost.
- [Dev and prod share one secret per client] → Accepted (single instance requested); the dev secret is only in `services/.env`.

## Migration Plan

1. Deploy the stack (CI recreates it). Before that, once, run the schema commands from the manual; then VoidAuth starts and prints the admin reset link.
2. Follow the manual: set the admin password, create the groups, the ProxyAuth domains and the users (give the owner all four groups with the e-mail used in Entra).
3. Web and Wichteln already use VoidAuth in the same deployment; the old Wichteln accounts are legacy afterwards.
4. Rollback: revert the commit and redeploy; Caddy and the old variables come back, VoidAuth's schema stays unused.
