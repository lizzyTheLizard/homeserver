## Context

`.github/renovate.json5` extends `config:recommended` and sets none of Renovate's limits. The defaults are `prHourlyLimit: 2` and `prConcurrentLimit: 10`. The workflow runs once a night, so the hourly limit caps one run at two new pull requests, and open major-update pull requests count against the concurrent limit.

## Decisions

- `prHourlyLimit: 0`: the hourly limit is meant to spread load over frequent runs; with one run per night it only delays updates. 0 means unlimited.
- `prConcurrentLimit: 30` instead of 0: still lets all waiting updates through, but keeps a bound if a mass update (such as a monorepo release) opens many pull requests, each running the full pipeline.
- `branchConcurrentLimit` is not set; by default it follows `prConcurrentLimit`.

## Risks

- A burst of pull requests runs many pipelines at once on first run. Accepted; they are independent and updates merge automatically.
