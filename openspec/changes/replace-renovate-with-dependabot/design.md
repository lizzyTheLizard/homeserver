# Design

## Context

- Renovate runs from `.github/workflows/renovate.yml` with a PAT, `.github/renovate.json5` holds the policy. The `main` ruleset no longer requires branches to be up to date, so pull requests no longer stall after a merge.
- Dependabot was used before (`450336b^`: `dependabot.yml`, an auto-merge workflow with a GitHub App token, an update-branch workflow). The update-branch workflow is not needed any more.
- A merge enabled with `GITHUB_TOKEN` starts no workflow run, so the main pipeline (`ci.yml`) would not deploy. The GitHub App `homeserver-automerge` enables auto-merge instead. A run started by Dependabot sees only Dependabot secrets, and `pull_request` (not `pull_request_target`) is used so that no untrusted code gets secrets.
- Dependabot has no custom managers: `ARG` versions in Dockerfiles with `# renovate:` markers are not updated.

## Goals / Non-Goals

**Goals:** the same behaviour as today for patch/minor (merged and deployed without manual work), majors left open and marked, `postgres` majors proposed with a migration warning but never merged, no more PAT.

**Non-Goals:** grouping, changing the ruleset, pipeline or deploy, security updates.

## Decisions

**1. `.github/dependabot.yml`.** Ecosystems `npm` (directories `/`, `/services/web`, `/services/wichteln`, `/services/backup`, `/services/dev-machine`), `github-actions` (`/` and `/.github/actions/setup`, because Dependabot does not look into composite actions of other folders), `docker` (the four service Dockerfiles) and `docker-compose` (`/infrastructure`). All `schedule: daily` at 05:00 `Europe/Zurich`, `cooldown.default-days: 1` (like the one-day Renovate age and pnpm's), `open-pull-requests-limit: 30` (Renovate allowed 30), no groups.

**2. Auto-merge workflow** `dependabot-auto-merge.yml`, `pull_request` trigger, `if: github.actor == 'dependabot[bot]'`. It reads `dependabot/fetch-metadata`; for patch and minor it creates a token of the GitHub App and runs `gh pr merge --auto --squash`; for major it adds the label `major` (created if missing) and a warning comment with the `GITHUB_TOKEN`. No approval step is needed: the ruleset requires no review (assumption, the old workflow approved because it did at that time; check the ruleset when applying).

**3. Dev-machine tools via npm.** `services/dev-machine/package.json` with exact versions of `@opencode/cli`, `@anthropic-ai/claude-code`, and `@fission-ai/openspec`, plus `package-lock.json`. The Dockerfile runs `npm ci` there and puts the `node_modules/.bin` directory on `PATH`. The directory is not in `pnpm-workspace.yaml` (npm lock file, not part of the workspace builds). Install scripts of opencode and Claude Code stay allowed through the `allowScripts` field of that `package.json` (npm refuses `--allow-scripts` for project installs). code-server stays out: its npm package refuses to install unless Node is 24 (`engines` and `postinstall.sh`), the standalone installer brings its own Node.

**4. GitHub CLI from apt, code-server and `.nvmrc` by hand.** The Dockerfile adds the signing key and the apt source of `cli.github.com` and installs `gh` with the other system packages, so the `ARG GH_VERSION` and the release download go away. The version is the latest at the time the image layer is built (the layer is cached until the Dockerfile above it changes). `.nvmrc` stays as it is, Dependabot cannot read it. A short "Versions updated by hand" section of the root `README.md` lists: `CODE_SERVER_VERSION` in `services/dev-machine/Dockerfile`; `.nvmrc`, to be bumped together with the `FROM node:` lines of the web, backup and wichteln Dockerfiles that Dependabot updates; `postgresql16-client` in `services/backup/Dockerfile` on a `postgres` major. Rejected: a pinned `gh` release download, a consistency check for `.nvmrc`, a `go.mod` to track gh.

**5. Major warning** is a label plus a comment, because Dependabot cannot change the title or description per update type. For a major of `postgres` (dependency name from the metadata) the comment is the data migration warning (migrate prod and dev, upgrade `postgresql16-client` in `services/backup/Dockerfile`) and the label is `db-migration`. Both are never auto-merged.

## Risks / Trade-offs

- `devlikeapro/waha:latest-2026.10.1` has a text prefix; Dependabot should match newer tags of the same shape (`latest-2026.11.1`) but this is unverified, check after the first run. Fallback: bump the two tags by hand.
- The App secrets must be copied to the Dependabot secrets by hand; until then the workflow fails for patch/minor and PRs need a manual merge.
- Not equal to Renovate: no title prefix, no monorepo grouping, no dependency dashboard, Dependabot rebases only on conflict (fine without the strict rule).
- Dependabot can only be tested for real after merge; verify after the first daily run.
