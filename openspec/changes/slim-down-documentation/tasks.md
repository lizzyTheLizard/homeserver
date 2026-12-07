# Tasks

## 1. Service READMEs

- [ ] 1.1 Create `services/web/README.md` (apps table, auth and `proxy.ts`, DB access and `owner_email`, assistant and WAHA client, web env vars by name, vitest projects and Storybook, migration rules moved from `db/README.md`, which is deleted, link to `infrastructure/README.md`); verify every fact against the current root README, `AGENTS.md` and code and that the file is at most about 80 lines
- [ ] 1.2 Create `services/wichteln/README.md` (four-step flow, own login and `ADMIN_USER`/`ADMIN_PASSWORD`/`SESSION_SECRET`, `GET /api/health`, `wichteln_*` tables and own migrations); link to the migration rules in `services/web/README.md`; verify against the current root README and `openspec/specs/wichteln/spec.md`
- [ ] 1.3 Create `services/backup/README.md` (schedule, dump, upload, retention, mail, `--now`, dev behaviour without upload, config variables by name, links to the restore, token and Brevo sections of `infrastructure/manual.md`); verify against `services/backup/src/config.ts` and `main.ts`
- [ ] 1.4 Create `services/dev-machine/README.md` (what runs in it, how to connect, authenticating opencode, worktrees in `~/worktrees/<name>`, link to the bootstrap section of `infrastructure/manual.md`); verify against `supervisord.conf`, the Dockerfile and `openspec/specs/dev-machine/spec.md`

## 2. Root README and `AGENTS.md`

- [ ] 2.1 Rewrite the root `README.md` as the short entry point described in design.md (description, service table with links, getting started, key commands, documentation list, license); verify it is at most about 50 lines and holds no content that moved to a service README
- [ ] 2.2 Slim `AGENTS.md` as described in design.md and link to the service READMEs instead of describing the services; verify that every remaining command and path still exists (run the listed commands' `--help`/dry forms where cheap) and the file is clearly shorter

## 3. Infrastructure docs

- [ ] 3.1 Create `infrastructure/manual.md` with prerequisites, start/stop/recreate, certificate bootstrap, status and renewal, backup, restore, OneDrive token, Brevo, dev machine bootstrap and keys, password changes, the collected "Quirks" and the new "Disk space" section (check, Docker usage, prune); verify that every operation of the old `infrastructure/README.md` sections 2, 4 and 5 appears in it and that each quirk named in design.md is listed
- [ ] 3.2 Shorten `infrastructure/README.md` to the how-it-works document described in design.md, linking to `manual.md`; verify that components, reachability, persistent state and deployment remain and the file is at most about 150 lines
- [ ] 3.3 Update `infrastructure/env.example` (token comment) and all links to moved sections; verify with a relative-link and anchor check over all touched Markdown files

## 4. OpenSpec config

- [ ] 4.1 Shorten `openspec/config.yaml` as described in design.md; compare old and new rule by rule and confirm no rule was added, removed or weakened; verify with `openspec instructions proposal|apply|archive --change slim-down-documentation --json` that the rules still arrive

## 5. Final checks

- [ ] 5.1 Run `pnpm lint:ci` and `pnpm test` for the affected packages and `openspec validate slim-down-documentation`; verify all pass

## Workflow follow-up

- Commit once, push and open a draft pull request after all tasks are done.
- Archive the change after the review.
