# Proposal

## Why

Renovate runs as a self-hosted workflow that needs its own token (`RENOVATE_TOKEN`, a fine-grained PAT that expires) and its own configuration. Dependabot is built into GitHub, needs no token to run and covers the same ecosystems. The reason for the earlier switch to Renovate, pull requests stalling under the strict "up to date with main" rule, is gone: the `main` ruleset has been relaxed already.

## What Changes

- Replace Renovate by Dependabot version updates with a similar setup: one pull request per dependency for npm/pnpm, GitHub Actions, Dockerfiles and the compose file, a daily schedule, a one-day cooldown.
- Patch and minor updates are merged automatically with GitHub auto-merge once "Quality Gate" passed; major updates stay open. A workflow arms the auto-merge and marks major updates with a label and a warning comment; a new `postgres` major gets a data migration warning instead.
- The tool versions in `services/dev-machine/Dockerfile` that Renovate updated through marker comments (opencode, Claude Code, OpenSpec) move into a `package.json` with lock file, so Dependabot's npm support covers them. The GitHub CLI is installed from GitHub's apt repository without a pinned version (it is the latest at image build time, no PRs for it any more). code-server (its npm package needs Node 24, the image has Node 26) keeps the standalone installer with a pinned version, and `.nvmrc` stays as it is; both are updated by hand (**BREAKING** for automation: no pull requests for them any more) and documented in the README.
- Delete `.github/renovate.json5` and `.github/workflows/renovate.yml`; add `.github/dependabot.yml` and `.github/workflows/dependabot-auto-merge.yml`.
- Documentation in `infrastructure/README.md` and `infrastructure/manual.md` follows.
- Not covered any more compared to Renovate: the `⚠️ MAJOR UPDATE:` title prefix and the description header (Dependabot cannot set them per update type), grouping of monorepo packages, and the warning in the title and description of a major PR (it is a label and comment now).

## Capabilities

### New Capabilities

### Modified Capabilities

- `infrastructure/pipeline`: the dependency bot is Dependabot instead of Renovate. The self-hosted Renovate workflow requirement is replaced by one for Dependabot's schedule, the coverage requirement loses the marker pinned tools, the auto-merge requirement is reworded, and the major update warning requirement is reduced to a label and comment, with a separate warning for `postgres`.

## Impact

- Deleted: `.github/renovate.json5`, `.github/workflows/renovate.yml`. New: `.github/dependabot.yml`, `.github/workflows/dependabot-auto-merge.yml`, `services/dev-machine/package.json` and `package-lock.json`. Edited: `README.md`, `services/dev-machine/Dockerfile`, `.github/scripts/detect-changes.test.mjs`, `infrastructure/README.md`, `infrastructure/manual.md`, `services/dev-machine/README.md` if it mentions versions.
- Secrets (one-time, in the GitHub UI, cannot be done from code): `AUTOMERGE_APP_CLIENT_ID` and `AUTOMERGE_APP_PRIVATE_KEY` of the GitHub App `homeserver-automerge` must exist as **Dependabot secrets** (a run started by Dependabot sees only those). `RENOVATE_TOKEN` can be deleted afterwards.
- Open Renovate pull requests must be closed once; Dependabot opens its own.
- Dependabot security alerts are a separate feature and stay as they are.
