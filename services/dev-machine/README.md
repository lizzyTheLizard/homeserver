# Dev machine

The development container on the home server and the only supported place to develop. It runs, managed by `supervisord`: an SSH server, code-server (VS Code in the browser), `opencode serve` and, when started, Storybook. The image carries Node, pnpm, the GitHub CLI, the PostgreSQL client tools, opencode, Claude Code and OpenSpec; the Playwright OS dependencies are installed, the browser binaries are not.

## Connect

- **Browser VS Code:** <https://dev.gutschi.site:8443> (dev login)
- **opencode:** <https://dev.gutschi.site:8444>, user `opencode` and the dev password. Authenticate a model provider once with `docker compose exec -it dev-machine opencode auth login`; it is stored in the persisted home.
- **Storybook:** <https://dev.gutschi.site:8445> while `pnpm --filter @homeserver/web storybook` runs
- **SSH:** `ssh dev@<host> -p 2222` (public key only)

The repository is cloned at `/home/dev/workspace` and the dev PostgreSQL runs next to it, so no local docker compose is needed. The home directory is a Docker volume and survives restarts and image updates. Work on parallel branches in worktrees outside the checkout: `git worktree add -b <name> ~/worktrees/<name> origin/main`; `.worktreeinclude` lists the env files to copy.

## First start

The entrypoint sets the git identity, installs the authorized keys, generates SSH keys, checks GitHub access (and prints the public key to add if it fails) and clones `REPO_URL`. Setup, key rotation and `SKIP_GITHUB_BOOTSTRAP` are described in the [operations manual](../../infrastructure/manual.md#dev-machine).
