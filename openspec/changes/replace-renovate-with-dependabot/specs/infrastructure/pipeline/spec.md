## MODIFIED Requirements

### Requirement: Patch and minor updates merge automatically, major updates do not

Dependabot pull requests for patch and minor updates SHALL be merged automatically once "Quality Gate" passed, and the merge SHALL start the pipeline on main. A failing one SHALL stay open. Major updates SHALL NOT be merged automatically. Dependabot SHALL rebase a pull request that conflicts with main.

#### Scenario: Several updates are open

- **WHEN** several patch or minor update pull requests are open and one merges
- **THEN** the others are not rebased or tested again and merge once their own "Quality Gate" passed

#### Scenario: An update conflicts with main

- **WHEN** a merge leaves another update pull request with a conflict
- **THEN** Dependabot rebases it, the pipeline runs again and it merges after a passed "Quality Gate"

#### Scenario: A failing update does not merge

- **WHEN** the "Quality Gate" of an update pull request fails
- **THEN** it is not merged and stays open

#### Scenario: A merge deploys

- **WHEN** an update pull request is merged automatically
- **THEN** the main pipeline runs and deploys it like any other merge

## ADDED Requirements

### Requirement: Dependabot opens a pull request per outdated dependency update

Dependabot SHALL check npm/pnpm packages (the root, the services and the dev-machine tools), GitHub Actions, Docker images in Dockerfiles and the compose file, and open one pull request per update, including major versions, only for releases at least one day old. It SHALL run once a day.

#### Scenario: Compose images are covered

- **WHEN** a newer version of a pinned image in `infrastructure/docker-compose.yml` is released
- **THEN** Dependabot opens a pull request that changes the tag

#### Scenario: A dev-machine tool is outdated

- **WHEN** a newer release of opencode, Claude Code or OpenSpec is published
- **THEN** Dependabot opens a pull request that updates the tool and its lock file, and the next dev-machine image contains it

#### Scenario: A young release gets no pull request yet

- **WHEN** a release is less than one day old
- **THEN** no branch and no pull request exist for it

### Requirement: Major updates are labelled and commented

The pull request of a major update SHALL carry the label `major` and a comment that warns it needs a manual merge after checking the release notes. A major version of `postgres` SHALL instead carry the label `db-migration` and a comment not to merge before the data migration and the upgrade of the backup image's PostgreSQL client are done.

#### Scenario: A major update is marked

- **WHEN** Dependabot opens a major update
- **THEN** it has the label `major` and a comment warning about the manual merge, and auto-merge is not enabled

#### Scenario: A PostgreSQL major upgrade warns about the migration

- **WHEN** Dependabot opens the pull request for a new major version of `postgres`
- **THEN** it has the label `db-migration` and the data migration warning instead of the generic one, and auto-merge is not enabled

## REMOVED Requirements

### Requirement: Renovate runs as a workflow of this repository

**Reason**: Dependabot is a GitHub feature and needs no workflow of its own to run; its schedule is part of the Dependabot requirement above.

**Migration**: `.github/workflows/renovate.yml` and the secret `RENOVATE_TOKEN` are deleted.

### Requirement: Renovate opens a pull request per outdated dependency update

**Reason**: Replaced by "Dependabot opens a pull request per outdated dependency update". Tool versions pinned with a marker comment are no longer updated (GitHub CLI) or moved to npm (the other tools).

**Migration**: See the dev-machine scenario of the replacing requirement.

### Requirement: Major update pull requests carry a warning

**Reason**: Dependabot cannot set a title prefix or description header per update type. Replaced by "Major updates are labelled and commented".

**Migration**: None; the label `major` and a comment take the place of the title and description warnings.
