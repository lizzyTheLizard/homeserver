# Design

## Context

`.github/renovate.json5` sets `minimumReleaseAge: '1 day'` and `prCreation: 'not-pending'`. Renovate sets a status `renovate/stability-days` on each branch (pending until the release is old enough). `not-pending` treats a branch whose only successful checks are such internal `renovate/` checks as pending until `prNotPendingHours` (25) have passed since the branch was last committed. The debug log of the dispatched run shows exactly this ("Successful checks are all internal renovate/ checks, so returning pending", "Branch is 0 hours old - skipping PR creation as prNotPendingHours is set to 25"). The "Pull request" pipeline runs only on `pull_request`, so no other check ever appears on a branch without a pull request. `rebaseWhen: 'behind-base-branch'` recommits every branch after each merge to main, resetting the age.

## Goals / Non-Goals

**Goals:**
- A pull request is opened as soon as Renovate finds an update, regardless of how often main changes.
- A pull request still merges only after a passed "Quality Gate".

**Non-Goals:**
- Preventing a red pipeline on a release younger than a day. The owner accepts it.
- Changing the rebase strategy, the automerge rules or the pull request limit.
- Changing the Renovate workflow or its schedule.

## Decisions

- **Remove the `prCreation: 'not-pending'` override** (the default is `immediate`): the pull request is opened with the branch. Alternatives rejected: `not-pending` with a lower `prNotPendingHours` (the age resets on every rebase, so any value above the interval between merges has the same problem), `status-success` (same missing-check reason) and `internalChecksFilter: 'strict'` (the branch and the pull request would appear only after the release is a day old, which the owner does not want).
- **Keep `minimumReleaseAge: '1 day'`**: Renovate still sets `renovate/stability-days` and arms automerge only for an old enough release, so the pull request does not merge before it.
- **Package rule for `major` before the `postgres` rule**: sets `commitMessagePrefix: '⚠️ MAJOR UPDATE:'` and a `[!WARNING]` `prHeader` (major update, manual merge required, check the release notes). Renovate applies matching rules in order and later ones override earlier ones, so the more specific `postgres` rule placed after it keeps its own prefix and header. `automerge: false` is not repeated: automerge is only enabled for `minor` and `patch`, so a major update is already manual; the rule only labels it.
- **Remove `platformAutomerge` and `prHourlyLimit`**: `platformAutomerge: true` is the default. The default `prHourlyLimit` of 2 only spreads out the creation of pull requests, which `prConcurrentLimit` already bounds.
- **Remove `branchConcurrentLimit`**: it existed because branches waiting for their minimum age had no pull request and counted against the branch limit. They have a pull request now, so the default (equal to `prConcurrentLimit`) is right again.

## Risks / Trade-offs

- pnpm refuses versions younger than a day, so a pull request opened on such a release fails its install. Nothing re-runs the pipeline when the release becomes old enough: Renovate pushes only when the branch is behind main (frequent here), so otherwise the pull request stays red until the failed jobs are re-run or a rebase is requested in the dependency dashboard.
- Pull requests for young releases count against `prConcurrentLimit` while they wait.
