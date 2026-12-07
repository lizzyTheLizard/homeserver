# Tasks

## 1. Dev machine image

- [x] 1.1 In `services/dev-machine/Dockerfile`, replace the `CLAUDE_CODE_VERSION` arg and npm install with `OPENCODE_VERSION` (`# renovate: datasource=npm depName=opencode-ai`) and `opencode-ai`; verify `docker build` succeeds and `opencode --version` prints the pinned version in the image.
- [x] 1.2 In `services/dev-machine/supervisord.conf`, replace `claude-remote-control` with an autostarted/autorestarted `opencode-web` program (`opencode web --hostname 0.0.0.0 --port 4096`, directory `/home/dev/workspace`, logs to stdout/stderr); verify `supervisorctl status` shows it RUNNING and `curl localhost:4096` inside the container answers.

## 2. Proxy and compose

- [x] 2.1 Add a `:8444` block to `infrastructure/caddy/Caddyfile` with dev `basic_auth` and `reverse_proxy dev-machine:4096`; verify with `caddy validate`.
- [x] 2.2 Add a `listen 8444 ssl http2` server block to `infrastructure/nginx/nginx.conf` forwarding to `caddy:8444` with WebSocket upgrade, `proxy_buffering off` and 86400s timeouts; verify with `nginx -t`.
- [x] 2.3 Publish `'8444:8444'` on the nginx service in `infrastructure/docker-compose.yml`; verify with `docker compose config`.

## 3. Documentation

- [x] 3.1 Update `README.md` (Getting started, architecture line, tree comment), `infrastructure/README.md` (ports table, dev-machine description, step 5.7 opencode login), and the `CLAUDE.md` dev-machine bullet, removing Remote Control/worktree text; verify with `grep -ri "remote.control" README.md infrastructure/README.md CLAUDE.md` returning nothing.

## 4. Verification

- [x] 4.1 Run `pnpm lint:ci` and the pipeline's stack start check (or `docker compose config` plus the dev-machine image build) and confirm the dev-machine container starts with both code-server and opencode-web running.
