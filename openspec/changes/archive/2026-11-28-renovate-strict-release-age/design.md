# Design

## Context

`.github/renovate.json5` sets `minimumReleaseAge: '1 day'` and `prCreation: 'not-pending'`. Renovate sets a status `renovate/stability-days` on each branch. `not-pending` treats a branch whose only successful checks are such internal `renovate/` checks as pending until `prNotPendingHours` (25) have passed since the last commit on it. The debug log of a dispatched run shows exactly this ("Successful checks are all internal renovate/ checks, so returning pending", "Branch is 0 hours old - skipping PR creation as prNotPendingHours is set to 25"). The "Pull request" pipeline runs only on `pull_request`, so no other check ever appears on a branch without a pull request. `rebaseWhen: 'behind-base-branch'`, needed because the ruleset requires up-to-date branches, recommits every branch after each merge to main and resets that age. pnpm has its own cooldown of one day.

## Goals / Non-Goals

**Goals:**
- A pull request is opened for every update once its release is old enough.
- Patch and minor updates merge automatically after a passed "Quality Gate".
- The configuration is as close to Renovate's defaults as possible.

**Non-Goals:**
- Keeping the "branches must be up to date" requirement; the owner relaxes it.
- Changing the Renovate token, author, schedule time or the "Pull request" and "CI" pipelines.

## Decisions

- **Relax the up-to-date requirement.** It is what forces Renovate to rebase every pull request after every merge. Without it Renovate's default `rebaseWhen: 'auto'` rebases only conflicting pull requests, which removes `rebaseWhen`, the `push: main` workflow trigger and the need for a pull request limit as a brake. The cost is that a pull request is tested against the `main` it branched from.
- **`minimumReleaseAge: '1 day'` with `internalChecksFilter: 'strict'`.** Renovate creates the branch, and with it the pull request (default `prCreation: 'immediate'`), only once the release is old enough, matching pnpm's cooldown, so a pull request never fails because of it. Alternatives rejected: `not-pending` (waits for a check that cannot exist before the pull request, and the age resets on every rebase), and an immediate pull request on a young release (the install fails until someone re-runs it; nothing re-runs it automatically).
- **Defaults for the rest.** `prConcurrentLimit` (10), `platformAutomerge` (true), `prCreation` (immediate) and `rebaseWhen` (auto) are not set. `prHourlyLimit` (2) is not set either; the current backlog is then opened over a few runs.
- **Automerge for `minor` and `patch` only.** A single package rule; the default for everything else is no automerge.
- **Package rule for `major` before the `postgres` rule**: sets `commitMessagePrefix: '⚠️ MAJOR UPDATE:'` and a `[!WARNING]` `prHeader` (major update, manual merge required). Matching rules apply in order and later ones override earlier ones, so the `postgres` rule after it keeps its own prefix and header. `automerge: false` is not repeated.
- **Keep `RENOVATE_TOKEN`, the author, `concurrency`, the nightly schedule and manual dispatch** of the workflow: pull requests created with `GITHUB_TOKEN` start no pipeline, and runs must not overlap.

## Risks / Trade-offs

- Strict filtering was read from the Renovate documentation and was not run in this repository. If pull requests are still missing after the first run, the dependency dashboard and a debug run show why.
- Updates wait in the dependency dashboard under "Pending Status Checks" until they are old enough; that is expected.
- Without the up-to-date requirement two automerged pull requests can interact without being tested together. The "CI" pipeline on `main` still tests every merge.
