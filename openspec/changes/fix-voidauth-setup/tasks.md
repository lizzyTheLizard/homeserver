# Tasks

## 1. opencode service

- [x] 1.1 Add `services/dev-machine/opencode-service.sh` (see design), copy it in the `Dockerfile` and use it in `supervisord.conf`; verify in a temporary HOME with a free port: API 401 without and 200 with the password, the script stays in the foreground, exits after `opencode service stop`, stops the service on `TERM`, and refuses to start without `OPENCODE_PASSWORD`
- [x] 1.2 Verify with that running service that the web interface is reachable on a non-loopback address and can open the repository checkout
- [x] 1.3 Pass `OPENCODE_PASSWORD` to `dev-machine` in `docker-compose.yml` and add a placeholder to `env.example`; verify with `docker compose config` if docker is available, else by the pipeline's stack start
- [x] 1.4 Update `services/dev-machine/README.md` (service instead of `serve`, login on 8444); verify no mention of `opencode serve` or VoidAuth for opencode remains

## 2. Reverse proxy

- [x] 2.1 Remove the VoidAuth includes from the 8444 server block in `nginx.conf`; verify the diff leaves ports 8443, 8445 and logs unchanged and run `nginx -t` if nginx is available, else rely on the pipeline's stack start
- [x] 2.2 Update `infrastructure/README.md` (login of 8444) and `manual.md` (groups, ProxyAuth table, delete the old 8444 domain, `OPENCODE_PASSWORD` under Passwords, VoidAuth-down quirk); verify with `grep -n '8444\|opencode' infrastructure/*.md`

## 3. OIDC clients

- [x] 3.1 Remove `OIDC_web_CLIENT_POST_LOGOUT_URLS` and `OIDC_wichteln_CLIENT_POST_LOGOUT_URLS` from `docker-compose.yml`; verify `grep -rn POST_LOGOUT infrastructure services` finds nothing
- [x] 3.2 Document in `manual.md` that client secrets must be printable ASCII, how to generate one, check it in the running `auth` container without printing it, and apply it (including `services/.env`); verify the check command reports `true` for a value with `ü` and `false` for a hex secret

## 4. Sign-in refusal

- [x] 4.1 Throw `AccessNotAllowedError` in `claims.ts` for a missing e-mail claim, with a log message that names the cause (missing e-mail or missing group), and update `claims.tests.ts`; verify with `pnpm --filter @homeserver/web vitest run app/shared/auth/claims.tests.ts` and lint
