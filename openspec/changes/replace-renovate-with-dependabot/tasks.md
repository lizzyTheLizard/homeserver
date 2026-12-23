## 1. Dependabot configuration

- [x] 1.1 Add `.github/dependabot.yml` (npm for `/`, the three services and `/services/dev-machine`; github-actions (`/` and `/.github/actions/setup`); docker for the four service Dockerfiles; docker-compose for `/infrastructure`; daily 05:00 Europe/Zurich, one-day cooldown, limit 30)
- [x] 1.2 Add `.github/workflows/dependabot-auto-merge.yml` (auto-merge via the GitHub App token for patch and minor; label `major` and warning comment for major, label `db-migration` and the data migration warning for a `postgres` major)

## 2. Dev-machine tools

- [x] 2.1 Add `services/dev-machine/package.json` and `package-lock.json` with opencode, Claude Code and OpenSpec (and the `allowScripts` field for the two with install scripts)
- [x] 2.2 Change `services/dev-machine/Dockerfile`: remove the marker comments and all five tool `ARG`s, install `gh` from the `cli.github.com` apt repository, install the other tools with `npm ci` and put them on `PATH`, keep code-server on the standalone installer with `ARG CODE_SERVER_VERSION` (comment: bumped by hand)
- [ ] 2.3 Build the dev-machine image and check that `gh`, `opencode`, `claude`, `openspec` and `code-server` start (not possible in the dev container, no docker; `npm ci` and the three npm tools were checked on Node 26, the image build runs in the pull request pipeline)

## 3. Remove Renovate

- [x] 3.1 Delete `.github/renovate.json5` and `.github/workflows/renovate.yml`
- [x] 3.2 Update `.github/scripts/detect-changes.test.mjs` (the file lists now refer to the Dependabot files)

## 4. Documentation

- [x] 4.0 Root `README.md`: add a section "Versions updated by hand" (`CODE_SERVER_VERSION`, `.nvmrc` together with the Node `FROM` lines, `postgresql16-client` on a `postgres` major) and mention that Dependabot does the rest

- [x] 4.1 `infrastructure/README.md`: replace the Renovate bullet by Dependabot and its auto-merge workflow
- [x] 4.2 `infrastructure/manual.md`: replace the Renovate bullet by the Dependabot secrets (`AUTOMERGE_APP_*` as Dependabot secrets, delete `RENOVATE_TOKEN`) (the GitHub CLI needs no entry any more, it comes from apt)
- [x] 4.3 Replace "Renovate dependency automation" by "Dependabot dependency automation" in the purpose of `openspec/specs/infrastructure/pipeline/spec.md`
- [ ] 4.4 `rg -i renovate` outside `openspec/changes` finds nothing left (the old requirements in the main spec go when the delta is synced on archive)

## 5. Verify

- [x] 5.1 Run lint and tests (`pnpm lint:ci`, `pnpm test`, the script tests in `.github/scripts`)
- [ ] 5.2 After merge (manual, by the owner): add the Dependabot secrets, delete `RENOVATE_TOKEN`, close open Renovate pull requests, check the first Dependabot run
