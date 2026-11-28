# Proposal

## Why

Renovate creates branches for outdated dependencies but opens no pull request for them. With `prCreation: 'not-pending'` it waits for a real status check on the branch. The only status on a Renovate branch is its own `renovate/stability-days`, and the "Pull request" pipeline runs only once a pull request exists, so Renovate treats the branch as pending until it is 25 hours old (`prNotPendingHours`). Every merge to main makes Renovate rebase all branches (`rebaseWhen: 'behind-base-branch'`), which resets that age, so the pull requests are never opened unless someone ticks them in the dashboard.

## What Changes

- Renovate opens a pull request as soon as it finds an update, also for a release younger than a day, by no longer overriding `prCreation` with `not-pending` (the default `immediate` applies). Such a pull request may fail its install, because pnpm refuses versions younger than a day, until the release is old enough; it then merges after its "Quality Gate" passed.
- Every major update gets a commit message prefix and a pull request header saying that it is a major update and needs a manual merge (a package rule for `major`, placed before the PostgreSQL rule, which keeps its own more specific warning).
- The settings `prCreation`, `platformAutomerge` and `prHourlyLimit` are removed; Renovate's defaults (`immediate`, `true`, 2 per hour) apply. `branchConcurrentLimit` is removed too: it only held branches that waited for their minimum age, and such branches have a pull request now.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pipeline`: updates are proposed immediately instead of waiting for their minimum age or a status check that cannot run before the pull request exists; major updates are marked for manual merge.

## Impact

- `.github/renovate.json5` only. No code, no workflow and no image change.
- The updates currently waiting in the dependency dashboard get their pull requests on the first Renovate run after the merge.
- A pull request for a release younger than a day can be red until the release is old enough and the pipeline runs again.
