## MODIFIED Requirements

### Requirement: Renovate opens pull requests for outdated dependencies and images

Renovate SHALL check the npm/pnpm packages, the GitHub Actions and the Docker images referenced by every Dockerfile and by the docker-compose file daily and open one pull request per dependency update, only for versions at least one day old, including major versions. The one-day age SHALL match the cooldown of the package manager, so that no pull request fails because of it. Dependabot SHALL NOT open version-update pull requests.

#### Scenario: Every Dockerfile is covered
- **WHEN** a Dockerfile exists in `services/web`, `services/wichteln`, `services/dev-machine` or `services/backup`
- **THEN** Renovate checks its images

#### Scenario: Compose images are covered
- **WHEN** a newer version of a pinned image in `infrastructure/docker-compose.yml` is released
- **THEN** Renovate opens a pull request that changes the tag

#### Scenario: One pull request per dependency
- **WHEN** several dependencies have newer versions
- **THEN** each update has its own pull request

#### Scenario: PostgreSQL major upgrades are proposed
- **WHEN** a new major version of `postgres` is released
- **THEN** Renovate opens a pull request for it, which is not merged automatically

#### Scenario: A PostgreSQL major upgrade warns about the data migration
- **WHEN** Renovate opens the pull request for a new major version of `postgres`
- **THEN** its title starts with a warning that a data migration is required and its description starts with a warning not to merge before the migration and the upgrade of the backup image's PostgreSQL client are done

#### Scenario: A major update is marked for manual merge
- **WHEN** Renovate opens the pull request for a major update other than `postgres`
- **THEN** its title starts with a warning that it is a major update and its description starts with a warning that it is not merged automatically and needs a manual merge

#### Scenario: The PostgreSQL warning stays specific
- **WHEN** Renovate opens the pull request for a new major version of `postgres`
- **THEN** it carries the data migration warning and not the generic major update warning

#### Scenario: A young release gets no pull request yet
- **WHEN** a release is less than one day old
- **THEN** no branch and no pull request exist for it until it is one day old

#### Scenario: An old enough update gets its pull request
- **WHEN** a release is at least one day old
- **THEN** its pull request is opened in the next Renovate run without anyone selecting it in the dependency dashboard, and its pipeline does not fail because of the release age

## RENAMED Requirements

- FROM: `### Requirement: Patch and minor dependency updates merge automatically and stay current with main`
- TO: `### Requirement: Patch and minor dependency updates merge automatically`

## MODIFIED Requirements

### Requirement: Patch and minor dependency updates merge automatically

Renovate pull requests for patch and minor updates SHALL be merged automatically once the required "Quality Gate" passed. The main branch SHALL NOT require pull requests to be up to date with main, so a merge does not make the other pull requests run their pipeline again. Renovate SHALL rebase a pull request that conflicts with main. Major updates SHALL NOT be merged automatically. No workflow of this repository except the Renovate workflow SHALL push to a Renovate branch.

#### Scenario: Several updates are open
- **WHEN** several patch or minor update pull requests are open and one of them merges
- **THEN** the others are not rebased or tested again because of it and merge once their own "Quality Gate" passed

#### Scenario: An update conflicts with main
- **WHEN** a merge to main leaves another update pull request with a merge conflict
- **THEN** Renovate rebases it, the pipeline runs again and it merges after a passed "Quality Gate"

#### Scenario: Major updates stay manual
- **WHEN** Renovate opens a major update
- **THEN** it is not merged automatically

#### Scenario: A failing update does not merge
- **WHEN** the "Quality Gate" of an update pull request fails
- **THEN** it is not merged and stays open

## ADDED Requirements

### Requirement: Renovate runs nightly and by hand as a GitHub Actions workflow

Renovate SHALL run as a workflow of this repository, using the repository's Renovate configuration, and no other Renovate instance (such as the hosted Renovate GitHub App) SHALL act on the repository. The workflow SHALL run every night and when started by hand, and the repository's Renovate configuration SHALL NOT restrict when it may act. Runs SHALL NOT overlap. The workflow SHALL authenticate with a token from the repository secret `RENOVATE_TOKEN` so that branch pushes and merges made by Renovate start the pipeline, and SHALL NOT open an onboarding pull request.

#### Scenario: Nightly run
- **WHEN** the nightly schedule fires
- **THEN** the Renovate workflow runs and opens or updates pull requests for outdated dependencies

#### Scenario: A merge to main starts no run
- **WHEN** a commit is pushed to the main branch, for example by merging a Renovate pull request
- **THEN** the Renovate workflow does not run; the next nightly or manual run continues

#### Scenario: A run can be started by hand
- **WHEN** the owner dispatches the Renovate workflow at any time of day
- **THEN** it runs immediately, optionally with a debug log level, and opens or updates pull requests without waiting for a time window

#### Scenario: Runs do not overlap
- **WHEN** a run is in progress and another is triggered
- **THEN** the second waits until the first has finished

#### Scenario: Renovate pull requests run the pipeline
- **WHEN** Renovate pushes a branch or merges a pull request
- **THEN** the pipeline starts for it, because the push was made with `RENOVATE_TOKEN` and not with `GITHUB_TOKEN`

## REMOVED Requirements

### Requirement: Updates waiting for their minimum age do not block other updates
**Reason**: Updates whose release is not yet old enough no longer exist as branches, and the rebases that made a limit on open pull requests necessary no longer happen, so Renovate's default limits apply.
**Migration**: None.

### Requirement: Renovate runs as a GitHub Actions workflow
**Reason**: The requirement also demanded a run after every push to main, which only served the rebasing that the relaxed up-to-date rule makes unnecessary; it is replaced by "Renovate runs nightly and by hand as a GitHub Actions workflow".
**Migration**: None.
