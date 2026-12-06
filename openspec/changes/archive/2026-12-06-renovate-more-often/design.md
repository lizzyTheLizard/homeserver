# Design

## Context

`renovate.yml` has a nightly cron (`0 3 * * *`) and `workflow_dispatch`. It had a `push: branches: [main]` trigger until `renovate-strict-release-age`, which removed it because the up-to-date requirement of the `main` ruleset made every merge rebase all Renovate branches and reset their age. That requirement is gone, so Renovate now rebases only conflicting pull requests and a run after a merge is cheap. The workflow already uses `concurrency: group: renovate` with `cancel-in-progress: false`, so overlapping triggers queue.

## Goals / Non-Goals

**Goals:**
- Pull requests for newly old-enough releases appear within two hours.
- Conflicts caused by a merge are rebased right after the merge.

**Non-Goals:**
- Changing the Renovate configuration, token, author, limits or the other pipelines.
- Adding a Renovate schedule to `renovate.json5`; the workflow triggers stay the only timing.

## Decisions

- **Cron `0 */2 * * *`.** "Every other hour" in UTC, on the hour. Alternatives: an offset minute to avoid GitHub's top-of-hour delays (rejected, the run time does not matter and the comment about timing then stays simple).
- **Re-add `push: branches: [main]`.** After a merge the other open pull requests may conflict and merged updates may unblock follow-ups. Renovate's own automerges also trigger it, which costs one extra short run per merge.
- **Keep the concurrency group unchanged.** GitHub keeps one pending run per group, so a burst of merges queues at most one further run; that run sees all merges. No `cancel-in-progress`, because cancelling a Renovate run mid-push can leave a branch half-updated.
- **No loop risk.** Renovate pushes only to `renovate/*` branches (not `main`); only a merge to `main` starts a run, and a run without changes merges nothing.

## Risks / Trade-offs

- More Actions minutes and a noisier Actions tab; the log of each run is small when nothing changed.
- A merge to `main` by Renovate starts a run while auto-merges of other pull requests may still be pending; the queued run handles them.
- The GitHub schedule is best effort; a run can be delayed or skipped under load. The push and manual triggers cover the gaps.
