# Tasks

## 1. VoidAuth in the stack

- [ ] 1.1 Prove the approach first: start VoidAuth against the dev database (`postgresdev`) with a role `voidauth`, schema `voidauth` and `search_path`; verify that it migrates, the admin reset link appears in its log and its tables exist only in schema `voidauth`. If it does not work, switch to a separate database and update design.md.
- [ ] 1.2 In `infrastructure/docker-compose.yml` replace the Casdoor service `auth` by VoidAuth (pinned image, `APP_URL`, `SESSION_DOMAIN`, `STORAGE_KEY`, `DB_*`, `TRUSTED_PROXIES`, `SIGNUP`, `SIGNUP_REQUIRES_APPROVAL=false`, `EMAIL_VERIFICATION`, `SMTP_*` from `.env`, health check); the idempotent schema/role SQL is the script `infrastructure/voidauth-init.sh`, referenced in the manual, run by hand before the first start and by the pull-request workflow; verify with `docker compose config` and by running the SQL twice (second run changes nothing).
- [ ] 1.3 Declare the OIDC clients `web` and `wichteln` via `OIDC_<id>_*` variables (secrets, redirect and post-logout URLs for prod, `dev.gutschi.site` and localhost, `web` restricted to group `web`); verify in VoidAuth's admin UI that both clients exist without manual creation.
- [ ] 1.4 Update `infrastructure/env.example`: add `VOIDAUTH_DB_PASSWORD`, `VOIDAUTH_STORAGE_KEY`, `WEB_OIDC_CLIENT_SECRET`, `WICHTELN_OIDC_CLIENT_SECRET`, `VOIDAUTH_SMTP_HOST`, `VOIDAUTH_SMTP_PORT`, `VOIDAUTH_SMTP_USER`, `VOIDAUTH_SMTP_PASS`; verify the placeholder template starts the stack (also check `.github/workflows` stack-start step still works with it).
- [x] 1.5 Verify the backup dump contains the `voidauth` schema (`pg_dump` has no schema filter; restore a dump into an empty database and check the VoidAuth tables); add a backup test if one fits the existing tests.

## 2. nginx gate, Caddy removal and opencode

- [ ] 2.1 Add the nginx snippets (`proxy.conf`, `auth-location.conf`, `proxy-auth.conf`), mount them in compose and route `auth.gutschi.site` to `auth:3000` with explicit forwarded headers; verify the VoidAuth sign-in page loads through nginx over TLS.
- [ ] 2.2 Rewrite the servers for `logs:443`, `www:8443`, `dev:8443`, `dev:8445` and `dev:8444` to use `auth_request` and proxy directly to dozzle, pgweb, code-server, Storybook and opencode; delete `infrastructure/caddy/`, the `caddy` service and the nginx `depends_on` on it. Verify with `nginx -t` and, on the dev stack, that an anonymous request is redirected to the sign-in, a `dev`-only user is refused on the log viewer and an `admin`-only user on the code server.
- [ ] 2.3 Remove `OPENCODE_SERVER_PASSWORD` from the dev-machine (compose, supervisord, README, manual); verify opencode answers through port 8444 for a `dev` member in the browser and with basic auth using VoidAuth credentials, including a long-lived streaming connection. If this cannot work, stop and report instead of weakening the gate.
- [x] 2.4 Remove `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `DEV_USERNAME`, `DEV_PASSWORD` and `WICHTELN_ADMIN_*` from compose, `env.example`, the manual and `README`s; verify with `grep -ri "ADMIN_PASSWORD\|DEV_PASSWORD\|caddy" infrastructure services .github` that nothing remains.
- [ ] 2.5 Document the one-time VoidAuth setup in `infrastructure/manual.md` (first admin, groups `admin`/`dev`/`web`/`wichteln-admin`, the ProxyAuth domains including the `*/*` fail-safe, creating users with the Entra e-mail, dropping the old `auth_*` tables, SSH as recovery path) and update `infrastructure/README.md` (components, access table, state); verify the documented steps on the dev stack end to end.

## 3. Web application

- [x] 3.1 Change `services/web/app/shared/auth/auth.ts`: scope `openid profile email groups`, no `select_account`, name from `name`/`preferred_username`, refuse sign-in without e-mail or without group `web`; add unit tests for the claim handling (member, non-member, missing e-mail, missing groups) and verify they pass with `pnpm --filter @homeserver/web vitest run --project unit`.
- [ ] 3.2 Show the "access not allowed" case on the authentication error page and verify it in the existing error page's tests or story.
- [x] 3.3 Update the web README, `services/.env` handling notes and `env.example` comments (OIDC now VoidAuth, Graph still Entra); verify the documented variable names match `config.ts`.

## 4. Wichteln

- [x] 4.1 Add migration `services/wichteln/db/005_oidc_accounts.sql` (columns `subject`, `email`, `legacy`; mark existing accounts legacy; drop password columns; unique name index over non-legacy accounts) and extend the migration/store tests; verify with `pnpm --filter @homeserver/wichteln vitest run`.
- [x] 4.2 Implement the OIDC login in Wichteln (config `OIDC_ISSUER`/`OIDC_CLIENT_ID`/`OIDC_CLIENT_SECRET`, start and callback routes, find-or-create account by `sub`, update username and e-mail, administrator from group `wichteln-admin`, userinfo fallback, safe return path); verify with tests for first sign-in, renamed user, missing claims, administrator, legacy name collision (no takeover).
- [x] 4.3 Remove password login, registration, password change/reset, `password.ts`, `registration.ts`, `ADMIN_USER`/`ADMIN_PASSWORD` and their pages/actions/tests; update the invite page (sign in / register buttons, return to the invite), the start page and the admin account list (username, e-mail, legacy marker, no reset); verify `pnpm lint` and the Wichteln tests pass.
- [x] 4.4 Update the Wichteln README and health check (503 without session secret or OIDC settings); verify `/api/health` answers 503 without each of them in a test.

## 5. Specs, pipeline and final checks

- [x] 5.1 Update `openspec/specs/README.md` and the Purpose lines of `infrastructure/app` and `infrastructure/reverse-proxy` (no Casdoor, no auth proxy) and `AGENTS.md`/root `README.md` mentions; verify with a grep for `Casdoor` and `Caddy`.
- [x] 5.2 Run `pnpm lint` and `pnpm test` for the affected packages and `openspec validate add-voidauth-sso --strict`; fix failures.
- [ ] 5.3 Integration check on the dev stack: self-register at VoidAuth, reach Wichteln, join through an invite link, request a password reset mail, confirm the user cannot open the web application or any internal tool, then grant `web`, `dev` and `admin` and confirm each now works.
