# Design

## Context

See proposal.md for motivation. Observed state on the dev machine (opencode 2.4.5):

- The Dockerfile runs `npm install -g … opencode-ai@${OPENCODE_VERSION}` (1.x). The running machine already has `@opencode/cli` 2.4.5 (`bin: opencode`, `postinstall.mjs`). `@anthropic-ai/claude-code` is on npm too, with a `postinstall` (`install.cjs`).
- npm 11 requires install scripts of global installs to be allowed with `--allow-scripts=<comma list>` (it is an error in a project-scoped install, fine for `-g`).
- `opencode web` is gone. `opencode serve [--hostname] [--port]` starts the v2 API and web server. Checked by running it: it always requires basic auth. With `OPENCODE_SERVER_PASSWORD` unset or empty it prints a random password; with the variable set, user `opencode` plus that password is accepted (200) and any other user or password is refused (401). The username cannot be changed, and the web UI itself loads without credentials, only the API is gated.
- Today Caddy gates `:8444` with `DEV_USERNAME` / `DEV_PASSWORD_HASH` and proxies to `dev-machine:4096`; nginx terminates TLS on 8444 and proxies to `caddy:8444`. Caddy gets `DEV_PASSWORD` from `infrastructure/.env`; the `dev-machine` service does not.

## Goals / Non-Goals

**Goals:**
- A rebuilt image installs the latest opencode 2 and Claude Code CLIs and serves opencode on 4096 again.
- One fixed, known credential for the opencode interface: the development password that Caddy used.

**Non-Goals:**
- A truly passwordless interface (not possible in opencode 2) or pairing links.
- Changing the code-server and Storybook routes, which stay behind Caddy.
- Configuring opencode's model provider; signing in with the Claude subscription stays a manual `opencode auth login` as described in the README.

## Decisions

**Install both packages with `@latest`, unpinned.** `npm install -g pnpm@… @opencode/cli@latest @anthropic-ai/claude-code@latest @fission-ai/openspec@…` with `--allow-scripts=@opencode/cli,@anthropic-ai/claude-code`. The user asked for the latest version, so the `OPENCODE_VERSION` ARG and its Renovate comment are removed rather than moved to the new package. Alternative: keep pinned ARGs for both and let Renovate bump them. Rejected because it contradicts "latest" and adds ARGs the user did not ask for. Consequence: builds are not reproducible, and Docker layer caching can keep an old version until the layer is invalidated (a change to the line or a `--no-cache` build, which CI does for a changed service).

**Allow scripts only for the two packages.** An explicit list instead of `--dangerously-allow-all-scripts` keeps the other globals (`pnpm`, `@fission-ai/openspec`) from running scripts.

**`opencode serve` with the password from the container environment.** `docker-compose.yml` adds `OPENCODE_SERVER_PASSWORD: '${DEV_PASSWORD}'` to the `dev-machine` service. supervisord children inherit the container environment, so `supervisord.conf` only changes the command to `opencode serve --hostname 0.0.0.0 --port 4096` and needs no `environment=` line or `%(ENV_…)s` expansion (which would stop supervisord from starting if the variable were missing). Alternative: put the password into `supervisord.conf` or a baked-in file; rejected, since credentials stay out of the image.

**Username stays `opencode`.** `DEV_USERNAME` cannot be applied because opencode fixes the basic-auth user. The docs name `opencode` as the user and the development password as the password. The password is shared with the Caddy-gated routes, so a password rotation in `.env` still needs one recreate of `caddy` and `dev-machine`.

**nginx forwards 8444 directly to `dev-machine:4096`.** The `:8444` block is removed from the `Caddyfile`; in `nginx.conf` only the `proxy_pass` target changes (`http://dev-machine:4096`), keeping the WebSocket/streaming headers and the 86400 s timeouts. Alternative: keep Caddy in front with basic-auth passthrough; rejected by the user's request, and a double login would be needed otherwise.

**`DEV_PASSWORD` is optional-safe in compose.** The existing `.env` already defines it (the Caddy route needs it). No new variable is introduced, so `infrastructure/env.example` is unchanged.

## Risks / Trade-offs

- [The opencode 2 CLI also starts a shared background service (`serve --service`) on demand, which may already hold port 4096 in the container] → Verify after deploy that `supervisorctl status opencode-web` is RUNNING; if the port is taken, the shared service is configured with `opencode service set` or stopped (see Open Questions).
- [The web UI loads without credentials; only the API is gated, and the traffic reaches opencode without Caddy's gate] → The API requires the password, nginx terminates TLS, and port 4096 is not published by compose.
- [Latest packages can break a build or the machine unexpectedly] → The image is built per change by CI and its start-up check runs before merge; a bad build is fixed by pinning in a follow-up.
- [Removing the Caddy gate lowers defence in depth for the opencode route] → Accepted by the request; the credential is the same strength as before.

## Migration Plan

1. Merge. CI builds and publishes `homeserver-dev-machine:latest`; the infra deploy recreates the whole stack with the new compose file, Caddyfile and nginx config.
2. Open `https://dev.gutschi.site:8444`, log in as `opencode` with the development password.
3. Sign in once with `docker compose exec -it dev-machine opencode auth login` (Claude subscription) if the volume has no credential yet.
4. Rollback: revert the commit and redeploy; the previous image's Dockerfile still exists in history.

## Open Questions

- If the shared opencode service already holds port 4096 in the container, should the supervisord program replace it (disable the service with `opencode service set disabled true`) or should `serve` use another port? This is settled during apply by observing what happens in the running container; neither answer changes the specs.
