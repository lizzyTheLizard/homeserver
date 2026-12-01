# Tasks

## 1. Repository configuration

- [ ] 1.1 In `.github/renovate.json5` add `prHourlyLimit: 0` and `prConcurrentLimit: 30` with a comment saying why (one nightly run must open all waiting pull requests)

## 2. Verify

- [ ] 2.1 Run `pnpm lint` and validate the configuration (`pnpm dlx --package=renovate renovate-config-validator .github/renovate.json5`)
- [ ] 2.2 After the merge, dispatch the Renovate workflow once and confirm in the dependency dashboard and the pull request list that all waiting updates get pull requests
