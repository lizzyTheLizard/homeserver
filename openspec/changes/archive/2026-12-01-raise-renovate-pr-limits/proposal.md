# Proposal

## Why

Renovate opens too few pull requests. The configuration sets no limits, so Renovate's defaults apply: at most 2 new pull requests per hour and at most 10 open at the same time. The nightly run therefore opens only two pull requests and leaves the other waiting updates in the dependency dashboard, and while ten pull requests are open (for example major updates awaiting a manual merge) no new ones are opened at all.

## What Changes

- `.github/renovate.json5` sets `prHourlyLimit: 0` (no hourly limit) and raises `prConcurrentLimit` from the default 10 to 30, so a single nightly run opens a pull request for every waiting update, while the number of open pull requests stays bounded.
- The `pipeline` spec states that the limits do not hold back updates.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pipeline`: Renovate opens the pull requests for all waiting updates in one run instead of two per hour.

## Impact

- `.github/renovate.json5` only.
- On the first run after the merge, all currently waiting updates get pull requests at once, so the pipeline runs for each of them; patch and minor updates then merge automatically after a passed "Quality Gate".
- Assumption: the rate limit is the cause. If the dependency dashboard still shows waiting updates after the change, the Renovate debug log of a manual run shows the reason.
