# Proposal

## Why

The Renovate workflow runs once a night, so a release that becomes one day old after the run waits up to a day for its pull request, and a conflict left behind by a merge to `main` is rebased only at the next night. The pipeline is not the bottleneck: running the existing workflow more often shortens both waits. Since the `main` ruleset no longer requires up-to-date branches, a run after a merge only rebases pull requests that really conflict, so the earlier reason for dropping the `push: main` trigger is gone.

## What Changes

- `.github/workflows/renovate.yml` runs every second hour (`0 */2 * * *`) instead of nightly, and additionally after every push to `main`. Manual dispatch stays.
- Nothing else in the workflow changes: same token, author, config, `concurrency` group (runs queue, never overlap) and no schedule in `renovate.json5`.
- The comment in `.github/renovate.json5` that says Renovate runs once a night is corrected.
- The operations documentation is updated.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pipeline`: the Renovate workflow runs every second hour, after every push to `main` and by hand, instead of nightly and by hand; a merge to `main` now starts a run.

## Impact

- `.github/workflows/renovate.yml`, `.github/renovate.json5` (comment only), `infrastructure/README.md`.
- About 12 scheduled runs per day plus one per merge, each a few minutes of GitHub Actions time; each run adds a branch-update push at most when something changed.
- A merge by Renovate itself (automerge) triggers one more Renovate run, which is expected and ends quickly when nothing is left to do.
