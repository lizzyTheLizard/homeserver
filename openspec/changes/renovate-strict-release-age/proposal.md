# Proposal

## Why

Renovate creates branches for outdated dependencies but opens no pull request for them. With `prCreation: 'not-pending'` it waits for a real status check that cannot exist before the pull request, and holds the branch for 25 hours; because the `main` ruleset requires up-to-date branches, every merge makes Renovate rebase all branches, which resets that age, so the pull requests are never opened. The rebase churn (`rebaseWhen`, the `push: main` trigger, the pull request and branch limits) exists only because of that ruleset.

## What Changes

- The `main` ruleset no longer requires branches to be up to date (a setting in GitHub, done by the owner). Renovate then rebases only a pull request that conflicts with `main`.
- The Renovate workflow no longer runs after every push to `main`; it runs nightly and by hand.
- `.github/renovate.json5` is reduced to the defaults plus: `minimumReleaseAge: '1 day'` with `internalChecksFilter: 'strict'` (the same cooldown as pnpm, so no branch or pull request exists before the release is old enough and the install never fails on it), automerge for minor and patch, and the existing labelling of major updates (a generic rule, and the more specific PostgreSQL rule after it). `prCreation`, `rebaseWhen`, `prConcurrentLimit`, `branchConcurrentLimit`, `platformAutomerge` and `prHourlyLimit` are removed.
- The operations documentation is updated accordingly.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pipeline`: pull requests are opened once a release is old enough and merge automatically for patch and minor updates without a rebase after every merge; the Renovate workflow no longer runs on pushes to `main`; major updates are marked for manual merge.

## Impact

- `.github/renovate.json5`, `.github/workflows/renovate.yml`, `infrastructure/README.md`.
- Outside the repository, the owner turns off "Require branches to be up to date before merging" in the `main` ruleset. A pull request is then tested against the `main` it was branched from, not the newest one.
- The updates currently waiting in the dependency dashboard get their pull requests on the first Renovate run after the merge.
