# Tasks

## 1. Repository configuration

- [x] 1.1 In `.github/renovate.json5` keep `minimumReleaseAge: '1 day'` and add `internalChecksFilter: 'strict'` with a comment on the shared cooldown; remove `prCreation`, `rebaseWhen`, `prConcurrentLimit`, `branchConcurrentLimit`, `platformAutomerge` and `prHourlyLimit`
- [x] 1.2 In `.github/renovate.json5` add a package rule for `matchUpdateTypes: ['major']` with `commitMessagePrefix` and `prHeader` stating a major update and the need for a manual merge, placed before the `postgres` rule
- [x] 1.3 In `.github/workflows/renovate.yml` remove the `push: branches: [main]` trigger and its comment
- [x] 1.4 In `infrastructure/README.md` describe the nightly and manual runs only, the relaxed ruleset and the rebase of conflicting pull requests only

## 2. Verify

- [x] 2.1 Run `pnpm lint` and validate the configuration (`pnpm dlx --package=renovate renovate-config-validator .github/renovate.json5`)
- [ ] 2.2 After the merge, the owner turns off "Require branches to be up to date before merging" in the `main` ruleset
- [ ] 2.3 Dispatch the Renovate workflow once and confirm in the dependency dashboard and the pull request list that the waiting updates get pull requests
