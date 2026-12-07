# Proposal

## Why

The dev machine still installs the opencode 1.x package `opencode-ai` and starts it with `opencode web`, which no longer exists in opencode 2. The installed CLI is already `@opencode/cli` 2.4.5, so the Dockerfile and `supervisord.conf` no longer match what is used day to day, and a rebuilt image would not serve the web interface. Using the Claude subscription from opencode also needs the `@anthropic-ai/claude-code` CLI, which the image does not provide.

## What Changes

- Install `@opencode/cli` instead of `opencode-ai`, allowing its install scripts (`npm install -g --allow-scripts=…`). The `OPENCODE_VERSION` build arg keeps its role but is set to the current 2.x version (2.4.5) and its Renovate comment tracks `@opencode/cli`.
- Install `@anthropic-ai/claude-code` as well, with its install scripts allowed, so opencode can use the Claude Code subscription. Its version comes from a new `CLAUDE_CODE_VERSION` build arg (currently 2.1.337) with a Renovate comment, like the other tools.
- Replace `opencode web --hostname 0.0.0.0 --port 4096` in `supervisord.conf` by `opencode serve --hostname 0.0.0.0 --port 4096`, the opencode 2 command for the API and web server.
- opencode 2 has no passwordless mode. `serve` always requires basic auth and prints a random password if none is set. The server therefore gets the development password from the container environment as `OPENCODE_SERVER_PASSWORD`, so it has a fixed, known credential. opencode's basic-auth username is fixed to `opencode` and cannot be set to `DEV_USERNAME`.
- Caddy no longer gates the opencode route: the `:8444` block is removed from the `Caddyfile` and nginx forwards port 8444 directly to `dev-machine:4096`. opencode's own login replaces the Caddy login.
- `DEV_PASSWORD` is passed to the `dev-machine` service in `docker-compose.yml`.
- Update the README files for the new login (username `opencode`, development password) and the `serve` command.
- **BREAKING**: the login for the opencode web interface changes its username from `DEV_USERNAME` to `opencode`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dev-machine`: the opencode web server is started with the opencode 2 `serve` command, authenticates itself with the development password, and the image carries the Claude Code CLI next to opencode, both in versions configured as build arguments (replacing the rule that the machine does not run Claude Code).
- `infrastructure`: the opencode web interface is no longer gated by the auth proxy (it gates itself with the development password) and nginx forwards port 8444 directly to the development machine.

## Impact

- `services/dev-machine/Dockerfile`, `services/dev-machine/supervisord.conf`
- `infrastructure/docker-compose.yml`, `infrastructure/caddy/Caddyfile`, `infrastructure/nginx/nginx.conf`
- `README.md`, `infrastructure/README.md`
- Specs `openspec/specs/dev-machine/spec.md` and `openspec/specs/infrastructure/spec.md`
- Renovate keeps `OPENCODE_VERSION` and `CLAUDE_CODE_VERSION` current through the `# renovate:` comments.
- Requires a recreate of the `dev-machine` and `nginx` / `caddy` containers after deploy.
