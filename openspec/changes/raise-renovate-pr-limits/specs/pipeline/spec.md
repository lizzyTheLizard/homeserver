## MODIFIED Requirements

### Requirement: Renovate opens pull requests for outdated dependencies and images

Renovate SHALL check the npm/pnpm packages, the GitHub Actions and the Docker images referenced by every Dockerfile and by the docker-compose file daily and open one pull request per dependency update, only for versions at least one day old, including major versions. The one-day age SHALL match the cooldown of the package manager, so that no pull request fails because of it. Renovate SHALL NOT limit how many pull requests it opens per hour and SHALL keep at most 30 open at the same time, so that one run opens the pull requests for all waiting updates. Dependabot SHALL NOT open version-update pull requests.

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

#### Scenario: All waiting updates get a pull request in one run
- **WHEN** more than two updates are waiting and fewer than 30 pull requests are open
- **THEN** one Renovate run opens a pull request for each of them
