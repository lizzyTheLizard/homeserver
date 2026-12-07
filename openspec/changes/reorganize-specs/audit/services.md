# Report GROUP=services (wichteln, backup, dev-machine)

Deltas written: `openspec/changes/reorganize-specs/specs/{wichteln,backup,dev-machine}/spec.md`. `openspec validate --strict` reports no errors for them (the remaining errors are in other agents' web/spec.md). All descriptions are <= 500 chars.

## 1. Audit table

### wichteln (22 requirements)
| Requirement | Verdict | Reason / evidence |
|---|---|---|
| Administrators manage groups through invite links | KEEP | actions in app/admin, app/verwaltung. The "Password is reset" scenario duplicates the account-list requirement. The validator forbids dropping scenarios, so it stays (block re-emitted unchanged). |
| Administrators reset any account's password from the account list | KEEP | app/admin/konten/page.tsx, store.resetPassword |
| Participants sign in with one account for all their groups | MODIFY | Added: names match ignoring case, 60-day cookie, HMAC signature check, logout (lib/session.ts, store.authenticateAccount) |
| An invite link adds the signed-in account to its group | KEEP | app/g/[token]/page.tsx, store.joinGroup |
| The start page leads a participant to their groups | KEEP | app/GroupOverview.tsx |
| Participants change their own password | KEEP | actions.changePassword, lib/registration.ts |
| A reset password must be changed on the next sign-in | KEEP | requireAccount, changePasswordPath |
| Participants register through the group's invite link | KEEP | actions.register, store.registerAccount |
| Participant passwords are never stored or shown in readable form | KEEP | scrypt with random salt (lib/password.ts) |
| The administrator sees progress, never wish contents | MERGE (rename + MODIFY) | Now "Group managers see progress, never wish contents"; absorbs the identical owner sentence/scenario from "Owners manage their groups" |
| Wishes are collected during the wish phase | MODIFY | "configured limits" replaced by the real ones: 120 / 2000 chars (actions.saveWish) |
| The administrator starts the selection phase | KEEP | store.startSelection |
| Selection never leaves a participant with their own wish | KEEP | lib/matching.ts |
| Wishes are anonymous to participants | KEEP | app/gruppen/[groupId]/page.tsx |
| State is persisted in PostgreSQL | MODIFY | Migrations run lazily on the first DB access (lib/db.ts getPool; the health check triggers it), not "at startup" |
| The app fails closed on missing configuration | MODIFY | Real behaviour: proxy.ts answers 503 on every route except /api/health, which also answers 503; admin user name is required too |
| Participants create and own groups | KEEP | verwaltung/actions.createOwnedGroup |
| Owners manage their groups | MODIFY | Progress sentence merged away. The "Owner cannot reset passwords" scenario stays (validator), duplicating the account-list requirement. |
| Owners can join and leave their own group | KEEP | joinOwnGroup / leaveOwnGroup |
| The management page explains how a group works | KEEP | GroupManagement.tsx "So funktioniert die Gruppe" |
| The administrator assigns group owners | KEEP | admin/actions.setOwner |
| Existing groups are preserved without an owner | REMOVE | One-off statement about the already applied migration 004; standing behaviour is covered by "assigns group owners" |

### backup (4 requirements)
| Requirement | Verdict | Reason / evidence |
|---|---|---|
| The production database is backed up nightly | MODIFY | In prod BACKUP_SCHEDULE and RETENTION_DAYS are REQUIRED. The `0 3 * * *` / 31 defaults exist only in development (config.ts `required(..., devDefault)`); the stack sets both in docker-compose. Added overlap-skip scenario (`protect: true`). Dropped the claim that the error names the invalid field. |
| Backups are uploaded to OneDrive | MODIFY | `ONEDRIVE_BACKUP_FOLDER` is required, no default `Homeserver` (only in env.example). Scenario now also states old dumps are not deleted after a failed upload. |
| The backup is built, checked and published like the other services | REMOVE | Pipeline behaviour (ci.yml, pull-request.yml); see section 4 |
| The outcome of every backup is reported by email | MODIFY | Shortened to <= 500 chars, all 6 scenarios kept (report.ts, mail.ts, config.ts) |

### dev-machine (6 requirements)
| Requirement | Verdict | Reason / evidence |
|---|---|---|
| SSH endpoint | MODIFY | The user is `dev`, not `ubuntu` (`AllowUsers dev`, sshd_config). Added a scenario for other users. |
| Browser-based development interfaces | MODIFY | Added: code-server runs with `--auth none` and is not published on a host port, so it relies on the proxy's dev login (supervisord.conf, Caddyfile). |
| Prepares the repository on start | MODIFY | Removed "SHALL NOT install an agent browser plugin" (nothing in the entrypoint refers to it). Added a scenario that an existing checkout is kept. |
| Carries the toolchain the repository needs | MODIFY | Merged with the agent-tools requirement; added gh, psql client, OpenSpec (Dockerfile) |
| Carries the current agent command-line tools | MERGE (REMOVE) | Folded into the toolchain requirement. Install-script flags are not behaviour. |
| opencode web server protected by the dev password | MODIFY | Dropped "opencode 2 server command" (the command is `opencode serve`, supervisord.conf). Password comes from OPENCODE_SERVER_PASSWORD in compose. |

## 2. NEW SPECS / ADDED requirements (all in existing paths, no new capability)
- wichteln: "Invite links are readable and hard to guess" (lib/inviteToken.ts)
- wichteln: "Sign-in continuation never leaves the app" (lib/continuePath.ts, open-redirect guard)
- wichteln: "Schema migrations are applied once, in order and unchanged" (lib/migrate.ts: advisory lock, hash check, ordering check)
- backup: "A rotated OneDrive refresh token is logged" (onedrive.ts)
- No new capability paths proposed. Everything undocumented in these three services fits the existing specs.

## 3. DEV-PROCESS CANDIDATES
None of the 3 specs contained coding-style, lint or workflow rules, apart from the pipeline requirement below. The `backup` build/lint/publish requirement is the only candidate.
- Full text: "The backup SHALL be its own package in the workspace under `services/backup`, SHALL be type-checked and linted with the shared configuration, and its image SHALL be published to GitHub Container Registry as `ghcr.io/<owner>/homeserver-backup:latest` from the service's own folder." (Scenarios: backup linted with the other packages; image published when "CI" runs on main.)
  - Relevant? Partly, and true: package.json `lint`/`lint:ci` use the root oxlint/oxfmt config. ci.yml builds `homeserver-backup` from services/backup/Dockerfile and pull-request.yml builds it too. The publish part belongs in infrastructure/pipeline (the build/publish matrix covers all services, so one generic requirement suffices), the shared lint rule in infrastructure/dev-process. I removed it from backup.

## 4. Uncertain / for the user to decide
1. **Backup "never uploads in development" is false in code.** AGENTS.md and the backup README say it, but `uploadToOneDrive` has no development check. Only `config.ts` supplies dummy values, so a dev run fails at the token request (and then, since runAndReport rethrows, the run fails; no mail in dev). The spec never claimed this, so I did not write it in. Either fix the code or the docs.
2. **Docs that disagree with the code (not touched by me):**
   - services/wichteln/README.md still describes the old model (admin enters names, generated passwords, "copy all credentials", passwords working only in one group). It conflicts with accounts and invite registration.
   - It also says the session secret needs 32+ characters. Nothing enforces that.
3. **Duplication kept only because of the validator:** the "Password is reset" scenario is in "Administrators manage groups…" and in "…reset any account's password…". The "Owner cannot reset passwords" scenario is in "Owners manage their groups". Merging them properly would mean removing scenarios, which `openspec validate --strict` rejects for a MODIFIED block. To fold the 22 wichteln requirements into fewer, REMOVE the old requirements and ADD new ones instead.
4. `removeParticipant` in the selection phase is silently ignored by the server action, and the UI hides the button. The spec says "refused". Behaviour is equivalent for users, so I left it.
5. The default recipient `matthias.graf@gutschi.site` is in the backup spec (and config.ts). Say if you would rather keep a personal address out of specs.
