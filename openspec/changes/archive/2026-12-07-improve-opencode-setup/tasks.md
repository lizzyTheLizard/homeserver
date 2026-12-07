# Tasks

## 1. Dev machine image and process

- [x] 1.1 In `services/dev-machine/Dockerfile` set `OPENCODE_VERSION=2.4.5` with the Renovate comment `datasource=npm depName=@opencode/cli`, add `CLAUDE_CODE_VERSION=2.1.337` with the comment `datasource=npm depName=@anthropic-ai/claude-code`, and install `@opencode/cli@${OPENCODE_VERSION}` and `@anthropic-ai/claude-code@${CLAUDE_CODE_VERSION}` in step 6 with `--allow-scripts=@opencode/cli,@anthropic-ai/claude-code`; update the step comment. Verify with `grep -n "opencode\|claude\|allow-scripts\|latest" services/dev-machine/Dockerfile` that no `opencode-ai` or `@latest` remains, and that the global install command runs successfully for these packages in a scratch prefix (`npm install -g --prefix <tmp> --allow-scripts=…`).
- [x] 1.2 In `services/dev-machine/supervisord.conf` change the `opencode-web` command to `opencode serve --hostname 0.0.0.0 --port 4096`. Verify with `grep -n "opencode" services/dev-machine/supervisord.conf` and by running that command with `OPENCODE_SERVER_PASSWORD=x` locally, then `curl -u opencode:x /api/info` returns 200 and a call without credentials returns 401.

## 2. Infrastructure routing and credential

- [ ] 2.1 In `infrastructure/docker-compose.yml` add `OPENCODE_SERVER_PASSWORD: '${DEV_PASSWORD}'` to the `dev-machine` service environment. Verify with `docker compose -f infrastructure/docker-compose.yml config` (with `DEV_PASSWORD` set) that the service receives it.
- [ ] 2.2 Remove the `:8444` block from `infrastructure/caddy/Caddyfile` and point the 8444 server in `infrastructure/nginx/nginx.conf` at `http://dev-machine:4096`, keeping the WebSocket headers and timeouts. Verify with `grep -n "8444" infrastructure/caddy/Caddyfile infrastructure/nginx/nginx.conf` (no Caddy route; nginx forwards to `dev-machine:4096`) and an nginx config test (`nginx -t` in the nginx image, or the pipeline stack start).

## 3. Documentation

- [x] 3.1 Update `README.md` (opencode access line: `opencode serve`, user `opencode` with the development password, login via `opencode auth login` for the Claude subscription) and `infrastructure/README.md` (route table: `nginx` → `dev-machine:4096` for 8444, the dev-auth note, the first-start steps and the password-rotation note, which must now also recreate `dev-machine`). Verify with `grep -n "opencode web\|8444\|caddy.*4096" README.md infrastructure/README.md` that no stale statement remains.
- [x] 3.2 Update `AGENTS.md` only if it names `opencode web` or the Caddy-gated route. Verify with `grep -n "opencode web" AGENTS.md`.

## 4. Specs and final checks

- [x] 4.1 Validate the change: `openspec validate improve-opencode-setup --type change --strict` passes.
- [ ] 4.2 Run `pnpm lint:ci` and, if the dev-machine image can be built here, `docker build -f services/dev-machine/Dockerfile .`; otherwise confirm the pipeline's dev-machine image build and stack start-up check pass on the PR.
- [ ] 4.3 After deploy confirm `supervisorctl status opencode-web` is RUNNING in the container and that `https://dev.gutschi.site:8444` asks for the user `opencode`. If port 4096 is already held by opencode's shared background service, resolve it as noted in the design's open question.

## Workflow follow-up

- Archive the change after the review requirements are satisfied (`openspec-archive-change`).
