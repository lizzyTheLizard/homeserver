# Proposal

## Why

The development machine is built around Claude Code and its Remote Control server, which needs a Claude subscription login and is reachable only through Anthropic's apps. We want to use opencode instead, which brings its own web interface and works with any model provider, and to reach that interface through the same proxy and credential as the other development tools.

## What Changes

- **BREAKING** Replace Claude Code with opencode in the `dev-machine` image: install `opencode-ai` instead of `@anthropic-ai/claude-code`, and run `opencode web` as an always-on supervisord service instead of `claude remote-control --spawn worktree`.
- opencode's web interface listens on port 4096 inside the container and is not published.
- Publish it as a new proxied development port 8444 on `dev.gutschi.site`: nginx terminates TLS (WebSocket/streaming capable, long timeouts) and forwards to Caddy, which gates it with the development credential and forwards to `dev-machine:4096`.
- **BREAKING** Drop the "each Remote Control session gets its own worktree" behaviour; opencode web works in the checkout in the development home.
- Update README, `infrastructure/README.md` (ports table, bootstrap step "sign in to Claude Code" becomes "authenticate opencode") and the Renovate version annotation.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dev-machine`: the agent web interface becomes opencode's own web server on a proxied port instead of Claude Code Remote Control; the Remote Control worktree requirement is removed.
- `infrastructure`: nginx also publishes port 8444, and the development credential also gates the opencode web interface.

## Impact

- `services/dev-machine/Dockerfile`, `supervisord.conf`
- `infrastructure/nginx/nginx.conf`, `infrastructure/caddy/Caddyfile`, `infrastructure/docker-compose.yml` (nginx ports)
- `README.md`, `infrastructure/README.md`, `CLAUDE.md` mention of Remote Control and worktrees
- Operators must publish/open port 8444 on the home server and authenticate opencode once inside the container (provider login persists in the `dev_home` volume).
