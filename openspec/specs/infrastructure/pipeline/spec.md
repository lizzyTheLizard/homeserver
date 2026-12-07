# infrastructure/pipeline Specification

## Purpose

Defines the GitHub Actions pipelines of the repository: the pull request checks (change detection, lint, tests, stack start, change guard, Quality Gate), the main-branch pipeline that publishes the images and deploys the stack, and the Renovate dependency automation.

## Requirements

### Requirement: Pull requests and merges to main run separate pipelines
The repository SHALL have two pipelines: "Pull request", which runs when a pull request is opened, updated or reopened, and "CI", which runs when a commit is pushed to the main branch and when dispatched by hand. Neither SHALL run for a push to any other branch.

#### Scenario: A pull request runs the pull request pipeline
- **WHEN** a pull request is opened, a commit is pushed to its branch, or it is reopened
- **THEN** the "Pull request" pipeline runs and "CI" does not

#### Scenario: A merge to main runs the CI pipeline
- **WHEN** a commit reaches the main branch, for example by merging a pull request
- **THEN** the "CI" pipeline runs for that commit and "Pull request" does not

#### Scenario: A feature branch without a pull request runs nothing
- **WHEN** a commit is pushed to a branch other than main that has no open pull request
- **THEN** no pipeline run starts

#### Scenario: A manual CI run is possible
- **WHEN** the "CI" pipeline is dispatched by hand
- **THEN** it runs like a merge to main

### Requirement: Superseded pull request runs are cancelled but main runs queue
A new commit on a pull request SHALL cancel that pull request's running pipeline, while "CI" runs on main SHALL queue and never be interrupted, so that a deploy is not cut off.

#### Scenario: A superseded pull request run is cancelled
- **WHEN** a new commit is pushed to a pull request while its pipeline is running
- **THEN** the running pipeline is cancelled and a new one starts

#### Scenario: Runs on main queue
- **WHEN** a second commit reaches main while the "CI" pipeline is running
- **THEN** the second run waits until the first has finished

### Requirement: The pull request pipeline detects what changed
The "Pull request" pipeline SHALL determine, by comparing the pull request against its base branch, which of the web application, Wichteln, backup and development machine services and whether the infrastructure changed. Its service test jobs and the stack start SHALL act only on what is reported as changed. The "CI" pipeline SHALL NOT detect changes.

#### Scenario: A change inside a service folder
- **WHEN** the pull request changes files under `services/<name>/` only
- **THEN** only that service is reported as changed

#### Scenario: A change to the stack definition
- **WHEN** files under `infrastructure/` change
- **THEN** the infrastructure is reported as changed, and a service only when its own files changed

#### Scenario: Nothing relevant changed
- **WHEN** the pull request changes only files outside services, infrastructure, shared workspace files and the pipeline, for example only `openspec/`
- **THEN** no service and no infrastructure is reported as changed

### Requirement: Shared workspace and pipeline changes widen the detection
A change to the root `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.nvmrc`, `.oxlintrc.json` or `.oxfmtrc.json` SHALL report every service as changed. A change to either pipeline workflow, to `.github/actions/` or to `.github/scripts/` SHALL report every service and the infrastructure as changed.

#### Scenario: A shared workspace file changes
- **WHEN** the pull request changes `pnpm-lock.yaml` or the shared lint configuration
- **THEN** every service is reported as changed

#### Scenario: The pipeline definition changes
- **WHEN** the pull request changes `.github/workflows/ci.yml`, a script under `.github/scripts/` or an action under `.github/actions/`
- **THEN** every service and the infrastructure are reported as changed

### Requirement: The pull request pipeline lints the whole repository without changing files
The "Pull request" pipeline SHALL run the check-only lint of every package from the repository root, covering lint rules and formatting, regardless of which services changed, and SHALL fail on a violation without modifying files. The job SHALL run in parallel to change detection and the change guard.

#### Scenario: Lint always covers every package
- **WHEN** a pull request changes only Wichteln
- **THEN** the lint job still checks the web application, Wichteln and backup

#### Scenario: A violation fails the lint job
- **WHEN** a file breaks a lint rule or is not formatted according to the shared configuration
- **THEN** the lint job fails, reports it and changes no file

#### Scenario: Lint runs in parallel to detection
- **WHEN** the "Pull request" pipeline starts
- **THEN** the lint job, change detection and the change guard start at the same time

### Requirement: All packages share one lint and format configuration
The web application, Wichteln and the backup service SHALL be linted and formatted against the single configuration at the repository root, and no package SHALL carry its own lint or format configuration file.

#### Scenario: Every package uses the same rules
- **WHEN** any package is linted
- **THEN** the root lint and format configuration applies

### Requirement: The pull request pipeline tests only changed services
For each of the web application, Wichteln and backup reported as changed, the "Pull request" pipeline SHALL run that service's tests once change detection has finished; a service not reported as changed SHALL have its test job skipped. The development machine has no tests.

#### Scenario: A changed service is tested
- **WHEN** Wichteln is reported as changed
- **THEN** its test job runs

#### Scenario: An unchanged service is skipped
- **WHEN** the backup service is not reported as changed
- **THEN** its test job is skipped

#### Scenario: A failing test fails the pipeline
- **WHEN** a test job fails
- **THEN** the "Quality Gate" fails

### Requirement: The web application's tests run unit, integration and Storybook projects
The web test job SHALL run the unit project, the integration project and the Storybook interaction project, and SHALL install the Chromium browser (cached by Playwright version) before they run. The integration project SHALL run every server action's tests against an in-memory database seeded with all migrations of the web application.

#### Scenario: All three projects run
- **WHEN** the web application is reported as changed
- **THEN** the unit, integration and Storybook projects all run in its test job

#### Scenario: Chromium is installed for Storybook
- **WHEN** the web test job runs without a cached browser
- **THEN** it installs Chromium before running the Storybook project

#### Scenario: Integration tests use the real schema
- **WHEN** an integration test runs
- **THEN** it runs against an in-memory database carrying all migrations from `services/web/db`

### Requirement: The pull request pipeline starts the stack with the changed images
When any service or the infrastructure is reported as changed, the "Pull request" pipeline SHALL start the whole docker-compose stack on a runner with placeholder configuration (the example environment file and throw-away TLS certificates). It SHALL build the image of every changed service from the pull request's sources, use the published `latest` image for every other service, and publish nothing.

#### Scenario: A changed service runs with its own image
- **WHEN** the web application is reported as changed
- **THEN** the stack runs the web image built from the pull request and not the published one

#### Scenario: An unchanged service uses the published image
- **WHEN** Wichteln is not reported as changed
- **THEN** its image is not built and the stack uses the published `latest` Wichteln image

#### Scenario: A documentation-only pull request skips the stack
- **WHEN** no service and not the infrastructure is reported as changed
- **THEN** the stack start is skipped and does not block the "Quality Gate"

### Requirement: The stack start must be healthy and runs beside the tests
The stack start SHALL pass only when `docker compose up --wait` reports every container running and, where a health check is defined, healthy within 300 seconds. It SHALL start after change detection in parallel to the tests, SHALL stop and remove the stack and its volumes at the end, and SHALL perform no other check.

#### Scenario: A healthy stack passes
- **WHEN** every container reaches the running and healthy state in time
- **THEN** the stack start passes

#### Scenario: A failing container fails the stage
- **WHEN** a container exits or does not become healthy in time
- **THEN** the stage fails, container state and logs are shown, and the "Quality Gate" fails

#### Scenario: The stack starts in parallel to the tests
- **WHEN** change detection has finished
- **THEN** the stack start begins without waiting for the test jobs

### Requirement: The change guard lets only archived, synced changes through
The pull request pipeline SHALL run a change guard that fails when the pull request adds or modifies an in-flight change folder `openspec/changes/<name>/`. A pull request touching `openspec/changes/` MUST contain exactly one archived change `openspec/changes/archive/<date>-<name>/` whose `<name>` equals the head branch name, and for each delta spec `specs/<path>/spec.md` of it MUST change `openspec/specs/<path>/spec.md`. A pull request touching no change folder is out of scope.

#### Scenario: Unarchived change fails
- **WHEN** a pull request from branch `my-change` adds `openspec/changes/my-change/proposal.md`
- **THEN** the guard fails and tells the author to archive the change first

#### Scenario: Archived change passes
- **WHEN** a pull request from branch `my-change` adds `openspec/changes/archive/2026-11-01-my-change/specs/web/spec.md` and changes `openspec/specs/web/spec.md`
- **THEN** the guard passes

#### Scenario: Mismatched branch fails
- **WHEN** a pull request from branch `fix-stuff` adds `openspec/changes/archive/2026-11-01-my-change/`
- **THEN** the guard fails and reports that the expected branch is `my-change`

#### Scenario: Unsynced delta fails
- **WHEN** a pull request adds a delta spec for `web/cash` in its archived change but does not change `openspec/specs/web/cash/spec.md`
- **THEN** the guard fails and names that main spec as not synced

#### Scenario: Two archived changes fail
- **WHEN** a pull request adds two different archived change folders
- **THEN** the guard fails and reports that the branch names more than one change

#### Scenario: Archived change without deltas passes
- **WHEN** a pull request from branch `quick-fix` adds only `openspec/changes/archive/2026-11-01-quick-fix/proposal.md`
- **THEN** the guard passes

#### Scenario: Pull request without a change is out of scope
- **WHEN** a pull request touches no path under `openspec/changes/`, for example a dependency bump
- **THEN** the guard reports it as out of scope and does not fail

### Requirement: The change guard job also tests the pipeline scripts
The change guard job SHALL run the unit tests of the pipeline scripts under `.github/scripts/` before it checks the pull request, so a broken change detection or guard fails the pull request.

#### Scenario: A broken pipeline script fails the guard job
- **WHEN** a test of a script under `.github/scripts/` fails
- **THEN** the change guard job fails and the "Quality Gate" fails

### Requirement: Archiving keeps the change name
Archiving SHALL keep the change name as the suffix of the archived folder `openspec/changes/archive/<date>-<name>`, so the guard can bind a branch to its archived change.

#### Scenario: Archive folder keeps the name
- **WHEN** the change `my-change` is archived
- **THEN** its folder path ends with `my-change`

### Requirement: One quality gate decides the pull request run
The "Pull request" pipeline SHALL end with one job "Quality Gate" that depends on every other job and runs even when they failed, were cancelled or were skipped. It SHALL fail when any job failed or was cancelled and pass when every job succeeded or was skipped. It SHALL be the only status check required to merge into main. The "CI" pipeline SHALL have no quality gate.

#### Scenario: Everything passes
- **WHEN** every job of the pull request run succeeds
- **THEN** "Quality Gate" passes

#### Scenario: Unchanged services were skipped
- **WHEN** only the web application changed and every other service's test job is skipped
- **THEN** "Quality Gate" passes

#### Scenario: A job fails
- **WHEN** any job fails or is cancelled, including lint, change detection, the change guard or the stack start
- **THEN** "Quality Gate" still runs and fails

#### Scenario: A failing guard blocks the merge
- **WHEN** the change guard fails
- **THEN** "Quality Gate" fails and the pull request cannot merge

### Requirement: The CI pipeline publishes every image
The "CI" pipeline SHALL build the web application, Wichteln, backup and development machine as `linux/amd64` images from their service's Dockerfile and publish all four as `ghcr.io/lizzythelizard/homeserver-<name>:latest`, whether or not their service changed. The web image SHALL record commit, branch, pipeline run and build time as build arguments. "CI" SHALL NOT lint, test or start the stack.

#### Scenario: Every image is published on a merge
- **WHEN** a pull request that only changed Wichteln is merged to main
- **THEN** all four images are built and published

#### Scenario: The application image carries its revision
- **WHEN** the web image is built by "CI"
- **THEN** it receives the commit, branch, run id and build time as build arguments

#### Scenario: Main does not repeat the pull request checks
- **WHEN** the "CI" pipeline runs
- **THEN** no lint, test, change guard or stack start job runs

### Requirement: The CI pipeline deploys the whole stack once all images are published
After all four images were published, "CI" SHALL synchronise `infrastructure/` to `/opt/homeserver` on the server over SSH, pull the images, recreate every service with `docker compose up -d --force-recreate --remove-orphans` and prune unused images. It SHALL NOT deploy when any image build or publish failed, SHALL serialise concurrent deploys on the server, and SHALL have no per-service deploy.

#### Scenario: A merge deploys the stack
- **WHEN** the "CI" pipeline has published all images
- **THEN** the stack definition is synchronised and the whole stack is recreated, including unchanged services, and orphan containers are removed

#### Scenario: A failing image blocks the deploy
- **WHEN** any image build or publish fails
- **THEN** nothing is deployed

#### Scenario: A pull request never deploys
- **WHEN** the "Pull request" pipeline runs
- **THEN** no image is published and nothing is deployed

#### Scenario: Deploys are serialised
- **WHEN** a deploy starts while another one still runs on the server
- **THEN** it waits (up to 15 minutes) for the first to finish

### Requirement: Renovate runs as a workflow of this repository
Renovate SHALL run only as a workflow of this repository, every second hour, after every push to main and when started by hand (optionally with debug logging), with runs queued and never overlapping. It SHALL authenticate with the secret `RENOVATE_TOKEN` so that its pushes and merges start the pipeline, SHALL NOT open an onboarding pull request and SHALL author commits with the owner's GitHub noreply identity.

#### Scenario: Scheduled run
- **WHEN** the two-hourly schedule fires
- **THEN** the Renovate workflow runs and opens or updates pull requests for outdated dependencies

#### Scenario: A merge to main starts a run
- **WHEN** a commit is pushed to main
- **THEN** Renovate runs and rebases pull requests that conflict with the new main

#### Scenario: A push to another branch starts no run
- **WHEN** a commit is pushed to a branch other than main, for example a Renovate branch
- **THEN** the Renovate workflow does not run

#### Scenario: Runs do not overlap
- **WHEN** a run is in progress and another is triggered
- **THEN** the second waits until the first has finished

#### Scenario: Renovate pull requests run the pipeline
- **WHEN** Renovate pushes a branch or merges a pull request
- **THEN** the pipeline starts, because the push was made with `RENOVATE_TOKEN`

### Requirement: Renovate opens one pull request per outdated dependency
Renovate SHALL check the npm/pnpm packages, GitHub Actions, Docker images in every Dockerfile and in the compose file, and tool versions pinned with a Renovate marker in Dockerfiles, and open one pull request per update, including major versions, only for releases at least one day old and without a limit per hour (at most 30 open at once). Dependabot SHALL NOT open version-update pull requests.

#### Scenario: Compose images are covered
- **WHEN** a newer version of a pinned image in `infrastructure/docker-compose.yml` is released
- **THEN** Renovate opens a pull request that changes the tag

#### Scenario: A pinned Dockerfile tool is outdated
- **WHEN** a newer release of a tool pinned with a Renovate marker in a Dockerfile, such as GitHub CLI or code-server, is published
- **THEN** Renovate opens a pull request that changes the pinned version

#### Scenario: A young release gets no pull request yet
- **WHEN** a release is less than one day old
- **THEN** no branch and no pull request exist for it

#### Scenario: All waiting updates are opened in one run
- **WHEN** more than two updates are waiting and fewer than 30 pull requests are open
- **THEN** one run opens a pull request for each of them

### Requirement: Patch and minor updates merge automatically, major updates do not
Renovate pull requests for patch and minor updates SHALL be merged automatically once "Quality Gate" passed; a failing one SHALL stay open. Major updates SHALL NOT be merged automatically. The main branch SHALL NOT require pull requests to be up to date, so a merge does not re-run the other pull requests, and Renovate SHALL rebase a pull request that conflicts with main.

#### Scenario: Several updates are open
- **WHEN** several patch or minor update pull requests are open and one merges
- **THEN** the others are not rebased or tested again and merge once their own "Quality Gate" passed

#### Scenario: An update conflicts with main
- **WHEN** a merge leaves another update pull request with a conflict
- **THEN** Renovate rebases it, the pipeline runs again and it merges after a passed "Quality Gate"

#### Scenario: A failing update does not merge
- **WHEN** the "Quality Gate" of an update pull request fails
- **THEN** it is not merged and stays open

### Requirement: Major update pull requests carry a warning
The pull request of a major update SHALL have a title starting with "⚠️ MAJOR UPDATE:" and a description starting with a warning that it needs a manual merge. A major version of `postgres` SHALL instead carry "⚠️ DB MIGRATION REQUIRED:" and a warning not to merge before the data migration and the upgrade of the backup image's PostgreSQL client are done.

#### Scenario: A major update is marked
- **WHEN** Renovate opens a major update other than `postgres`
- **THEN** its title starts with "⚠️ MAJOR UPDATE:" and its description warns about the manual merge

#### Scenario: A PostgreSQL major upgrade warns about the migration
- **WHEN** Renovate opens the pull request for a new major version of `postgres`
- **THEN** it carries the data migration warning and not the generic major update warning
