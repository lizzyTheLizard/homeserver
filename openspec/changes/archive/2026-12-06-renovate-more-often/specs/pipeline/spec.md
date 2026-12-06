## REMOVED Requirements

### Requirement: Renovate runs nightly and by hand as a GitHub Actions workflow
**Reason**: Renovate now also runs every second hour and after every push to the main branch, so "nightly" and the scenario that a merge starts no run no longer hold.
**Migration**: Replaced by the requirement "Renovate runs regularly, after merges and by hand as a GitHub Actions workflow".

## ADDED Requirements

### Requirement: Renovate runs regularly, after merges and by hand as a GitHub Actions workflow

Renovate SHALL run as a workflow of this repository, using the repository's Renovate configuration, and no other Renovate instance (such as the hosted Renovate GitHub App) SHALL act on the repository. The workflow SHALL run every second hour, after every push to the main branch and when started by hand, and the repository's Renovate configuration SHALL NOT restrict when it may act. Runs SHALL NOT overlap. The workflow SHALL authenticate with a token from the repository secret `RENOVATE_TOKEN` so that branch pushes and merges made by Renovate start the pipeline, and SHALL NOT open an onboarding pull request.

#### Scenario: Scheduled run
- **WHEN** the two-hourly schedule fires
- **THEN** the Renovate workflow runs and opens or updates pull requests for outdated dependencies

#### Scenario: A merge to main starts a run
- **WHEN** a commit is pushed to the main branch, for example by merging a Renovate pull request
- **THEN** the Renovate workflow runs and rebases pull requests that conflict with the new main

#### Scenario: A push to another branch starts no run
- **WHEN** a commit is pushed to a branch other than main, for example a Renovate branch
- **THEN** the Renovate workflow does not run because of it

#### Scenario: A run can be started by hand
- **WHEN** the owner dispatches the Renovate workflow at any time of day
- **THEN** it runs immediately, optionally with a debug log level, and opens or updates pull requests without waiting for a time window

#### Scenario: Runs do not overlap
- **WHEN** a run is in progress and another is triggered
- **THEN** the second waits until the first has finished

#### Scenario: Renovate pull requests run the pipeline
- **WHEN** Renovate pushes a branch or merges a pull request
- **THEN** the pipeline starts for it, because the push was made with `RENOVATE_TOKEN` and not with `GITHUB_TOKEN`
