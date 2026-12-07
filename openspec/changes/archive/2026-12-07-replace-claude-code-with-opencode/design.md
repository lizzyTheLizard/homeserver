# Design

## Context

The dev machine runs sshd, code-server (8080) and `claude remote-control --spawn worktree` under supervisord. Dev UIs follow one pattern: nginx publishes a port with TLS, forwards to `caddy:<same port>`, Caddy applies `basic_auth` with the dev credential and proxies to `dev-machine:<port>` (8443 → 8080, 8445 → 6006). Unlike Remote Control (outbound only), `opencode web` is an HTTP server and fits this pattern. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- opencode installed in the image at a Renovate-tracked version and started as a supervised service.
- A new proxied port with the same auth and TLS as the other dev UIs.
- Agent guidance and OpenSpec skills in the locations opencode reads (`AGENTS.md`, `.agents/skills/`), with nothing Claude-specific left.

**Non-Goals:**
- Migrating existing Claude sessions or their history.
- Adding opencode's own server password; the Caddy credential is the gate.
- Provisioning provider API keys.

## Decisions

- **Port 8444 externally, 4096 internally.** 8444 sits between the two existing dev UI ports and is unused; 4096 is opencode's default so no extra flags beyond `--hostname 0.0.0.0 --port 4096`. Alternative: reuse 8443 on a sub-path — rejected, opencode's web app assumes root path.
- **Auth only at Caddy.** Follows the existing pattern; `dev-machine` is not published, only reachable on the compose network. Alternative: also set `OPENCODE_SERVER_PASSWORD` — rejected as double basic auth would fight over the `Authorization` header.
- **nginx block copied from the 8443 (code-server) block**: WebSocket upgrade, `proxy_buffering off`, 86400s timeouts, since opencode streams over SSE/WebSocket.
- **Install via npm (`opencode-ai`)**, next to pnpm and openspec in the existing step, with a `# renovate: datasource=npm depName=opencode-ai` annotation replacing the Claude Code one.
- **Working directory `/home/dev/workspace`**, as the old service. The worktree-per-session feature is dropped, not replicated by the service.
- **Worktrees by hand, outside the checkout.** The OpenSpec workflow creates one worktree per change at `~/worktrees/<change>` (in the persisted dev home, so tools scanning the checkout never see it and no `.gitignore` entry is needed). The `.claude/worktrees/` ignore entry is removed.
- **`CLAUDE.md` becomes `AGENTS.md`** (the file opencode reads), and the OpenSpec skills are regenerated with `openspec init --tools opencode` into `.agents/skills/`; `.claude/skills/` is deleted.
- **Provider credentials** live in `~/.local/share/opencode/auth.json`, inside the persisted `dev_home` volume; authenticated once via `docker compose exec -it dev-machine opencode auth login`.

## Risks / Trade-offs

- [Web UI exposed if Caddy is misconfigured: it can run shell commands] → Caddy block mirrors the proven 8443 one; only nginx publishes the port; verified by a request without credentials returning 401.
- [`opencode web` CLI flags may differ in the pinned version] → verify with `opencode web --help` while building the image.
- [Loss of automatic per-session worktrees] → the OpenSpec workflow and README document creating them by hand in `~/worktrees/<change>`; accepted by the request.
- [Port 8444 must be reachable on the home server/firewall] → noted in the infrastructure README.

## Migration Plan

Merge → CI builds the image and deploys → open port 8444 if filtered → `docker compose exec -it dev-machine opencode auth login` once. Rollback: revert the commit; the previous image and nginx config return.
