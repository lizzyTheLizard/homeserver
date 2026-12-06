# Tasks

## 1. Repository configuration

- [ ] 1.1 In `.github/workflows/renovate.yml` change the cron to `0 */2 * * *`, add `push: branches: [main]` and update the comment above the triggers (timing is decided in the workflow only, `renovate.json5` has no schedule)
- [ ] 1.2 In `.github/renovate.json5` correct the comment on `prHourlyLimit` that says Renovate runs once a night
- [ ] 1.3 In `infrastructure/README.md` describe the runs as every second hour, after each push to `main` and on demand

## 2. Verify

- [ ] 2.1 Run `pnpm lint` and validate the configuration (`pnpm dlx --package=renovate renovate-config-validator .github/renovate.json5`)
- [ ] 2.2 After the merge, confirm in the Actions tab that the merge started a Renovate run and that the next even hour starts a scheduled one
