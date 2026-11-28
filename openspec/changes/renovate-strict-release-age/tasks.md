# Tasks

## 1. Renovate configuration

- [x] 1.1 In `.github/renovate.json5` remove the `prCreation: 'not-pending'` override, `platformAutomerge`, `prHourlyLimit` and `branchConcurrentLimit`, and explain in the comment on `minimumReleaseAge` that a pull request is opened at once and may fail its install until the release is old enough
- [x] 1.2 In `.github/renovate.json5` add a package rule for `matchUpdateTypes: ['major']` with `commitMessagePrefix` and `prHeader` stating a major update and the need for a manual merge, placed before the `postgres` rule

## 2. Verify

- [x] 2.1 Run `pnpm lint` and check that `.github/renovate.json5` is valid (`pnpm dlx --package=renovate renovate-config-validator .github/renovate.json5`)
- [ ] 2.2 After the merge, dispatch the Renovate workflow once and confirm in the dependency dashboard and the pull request list that the waiting updates get pull requests
