## MODIFIED Requirements

### Requirement: Renovate opens pull requests for outdated dependencies and images

Renovate SHALL check the npm/pnpm packages, the GitHub Actions and the Docker images referenced by every Dockerfile and by the docker-compose file daily and open one pull request per dependency update, including major versions. A pull request SHALL be opened as soon as Renovate finds the update, also for a version younger than one day, and SHALL NOT wait for a status check that can only run once the pull request exists. Dependabot SHALL NOT open version-update pull requests.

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

#### Scenario: An update gets its pull request without waiting
- **WHEN** Renovate finds an update and merges to main keep happening
- **THEN** the pull request for it is opened in that Renovate run, without anyone selecting it in the dependency dashboard

#### Scenario: A very young release gets a pull request that merges only after it passed
- **WHEN** a release is less than one day old
- **THEN** a pull request is opened for it, and it is merged only after its "Quality Gate" passed

## ADDED Requirements

### Requirement: The number of open Renovate pull requests stays limited

The number of open Renovate pull requests SHALL stay limited, so that the pipeline runs they cause after each merge stay bounded.

#### Scenario: Open pull requests stay limited
- **WHEN** more updates are ready than the limit of open pull requests allows
- **THEN** only that many pull requests are open at once and the rest follow as they merge

## REMOVED Requirements

### Requirement: Updates waiting for their minimum age do not block other updates
**Reason**: Updates whose release is not yet old enough no longer wait as branches without a pull request; they get a pull request at once, so there is nothing that waits and uses up a branch limit.
**Migration**: The limit on open pull requests is kept as its own requirement, "The number of open Renovate pull requests stays limited".
