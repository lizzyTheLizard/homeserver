# Design

## Context

See proposal.md. Today the same facts live in several places: the root README, `AGENTS.md`, `infrastructure/README.md`, `openspec/config.yaml` and the specs. `AGENTS.md` and the `openspec/config.yaml` operations guidance are the only files agents are guaranteed to read, so they may be short but must stay correct and self-sufficient for their purpose. `infrastructure/` is synced as a whole to the production host (`rsync` in `ci.yml`), so its documents must keep working without the rest of the repository.

## Goals / Non-Goals

**Goals:**

- Every fact lives in exactly one file; the other files link to it.
- Each file has one audience: README for humans arriving at the repo, service READMEs for people working on that service, `AGENTS.md` for agents, `config.yaml` for the OpenSpec workflows.

**Non-Goals:**

- Changing `openspec/specs/**` or any infrastructure behavior (compose, nginx, caddy, certbot).
- Changing any workflow rule, command, script or code.

## Decisions

**One owner per topic.**

| Topic                                                                                                                     | Single place                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| What the project is, service list, quick start, key commands, license                                                     | root `README.md`                                                                                    |
| Web apps, auth, assistant and WAHA client, web env vars, tests and Storybook                                              | `services/web/README.md`                                                                            |
| Wichteln flow, its login, env vars                                                                                        | `services/wichteln/README.md`                                                                       |
| Backup behaviour, config, local run                                                                                       | `services/backup/README.md`                                                                         |
| Dev machine contents and access                                                                                           | `services/dev-machine/README.md`                                                                    |
| How the infrastructure works: components, reachability, persistent state, deployment                                      | `infrastructure/README.md` (shortened)                                                              |
| How to operate it: start/stop, certificates, backup/restore, tokens, passwords, dev machine bootstrap, quirks, disk space | `infrastructure/manual.md` (new)                                                                    |
| Pipeline details                                                                                                          | `openspec/specs/pipeline/spec.md`, `.github/workflows`; Renovate policy in `.github/renovate.json5` |
| Complete environment variable list                                                                                        | `infrastructure/env.example` (no table in any README)                                               |
| Migration rules                                                                                                           | `services/web/README.md` (the `db/README.md` is removed)                                            |
| Agent rules and conventions                                                                                               | `AGENTS.md`                                                                                         |
| Workflow rules injected into OpenSpec                                                                                     | `openspec/config.yaml`                                                                              |

Alternative considered: one big root README with sections per service. Rejected: it is what we have today and is why it duplicates and grows.

**Root README (about 40 lines).** Title and two-sentence description; a table `service → one line → link`; "Getting started" with the three lines needed on the dev machine plus a link to `infrastructure/README.md` for access; the commands table cut to `dev`, `build`, `test`, `lint`, `storybook`; a "Documentation" list (service READMEs, `infrastructure/README.md`, `AGENTS.md`, `openspec/`); the license. The environment table, workflow table, architecture, repository layout and tests sections are removed from it.

**Service READMEs.** Each starts with one sentence on what the service is, then only what needs explaining: web (apps table, auth via `proxy.ts`, DB access helpers and `owner_email`, assistant and WAHA, web env vars by name, the three vitest projects, link to `db/README.md`); wichteln (the four-step flow, own login and its env vars, health endpoint, `wichteln_*` tables, own migrations); backup (schedule, dump, upload, mail, retention, `--now`, dev behaviour without upload, links to the restore and token sections of `infrastructure/README.md`); dev-machine (what runs in it, how to connect, authenticating opencode, worktrees outside the checkout, link to the bootstrap section). No file lists, no repeated commands from the root README, no trivial setup.

**Infrastructure docs.** `infrastructure/README.md` keeps the component table, how things are reachable, persistent state (volumes, bind mounts), and a short "Deployment" paragraph (two workflows, what CI publishes and deploys, Renovate in a sentence with a pointer to `renovate.json5`). `infrastructure/manual.md` takes the commands: prerequisites and `.env`, start/stop/recreate, certificate bootstrap, status and renewal, manual backup, restore, OneDrive token, Brevo, dev machine bootstrap and keys, password changes. It ends with "Quirks" (one list of every gotcha currently scattered over the file: the backup directory must belong to uid 1000, a certificate must exist before the nginx block that uses it, Postgres applies the password only on first init, change the Casdoor default login, WAHA sessions and `postgres_wichteln_data` are not backed up, the dev database password is fixed, removed SSH keys are not pruned, port 8444 must be open, `down -v` deletes data, `SKIP_GITHUB_BOOTSTRAP`, nginx reloads certificates only every 6 hours) and "Disk space": `df -h`, `du -xh --max-depth=1`, `ncdu` for the machine and the dev home; `docker system df [-v]` for what Docker uses; `docker image prune -a`, `docker builder prune` and `docker system prune` to clean up, with the warning that `--volumes` removes unused named volumes and may delete data. Both files stay usable on the production host without the rest of the repository, so they link to each other only.

Alternatives considered: keeping it as one file with a table of contents (rejected: it is why it is 517 lines); placing the manual at the repository root (rejected: it is deployed with `infrastructure/`).

**Migrations.** The rules are needed by whoever writes migrations, which in practice is the web service; Wichteln has its own `lib/migrate.ts` but the same rules. They go to `services/web/README.md` and `services/wichteln/README.md` links there. Alternative: the root README (rejected: it must stay short). Alternative: keep `db/README.md` (rejected: a one-topic file next to the SQL that nobody opens).

**`AGENTS.md`.** Keep: dev-machine note and the commands an agent cannot derive (single test file, vitest project filter, Playwright install), the OpenSpec workflow as one short paragraph that points to `openspec/config.yaml` for the binding rules, the architecture rules an agent would otherwise get wrong (Server Actions in `server.ts`, `proxy.ts` auth, `transactional`/`nontransactional`, `owner_email`, test project naming) and the Conventions list. Drop: the per-service descriptions (replaced by links to the service READMEs), the CI paragraph and the repetition of the README commands list. Ops points to `infrastructure/manual.md`.

**`openspec/config.yaml`.** Keep only what the workflows must be told: `context` shrinks to the change/branch/worktree invariant and the one-time workspace setup; `rules.proposal` shrinks to the scope rule (name, workspace and "do not widen scope" in two bullets); `operations.apply.guidance` and `operations.archive.guidance` keep the commit format with trailers, the single commit and push, the draft PR format, the archive commit isolation and the PR follow-up and failure handling, each as one tight bullet. Wording is reduced, no rule is added, removed or weakened.

Alternative considered: moving all of `operations.*` into `AGENTS.md`. Rejected: the apply and archive rules must be injected into the stock workflows at the right moment, which only `config.yaml` does; `AGENTS.md` would be read once and forgotten mid-workflow.

## Risks / Trade-offs

- [A dropped detail was still needed] → Every removed paragraph is either moved to its owner file (listed above) or already present in `infrastructure/README.md`, `env.example` or the specs. The apply step checks each removed section against its new location.
- [Shortened `config.yaml` changes workflow behavior] → The apply step compares old and new rule by rule; the existing `workflow` and `ci/change-guard` specs are the acceptance reference and must still hold.
- [Broken links after moving sections] → A link check over all touched Markdown files (relative links and anchors) is part of the tasks. The section anchors inside the infrastructure files are rebuilt and checked.
- [Wichteln flow and env var details exist in `openspec/specs/wichteln`] → The service README stays at overview level and does not copy requirement text.
