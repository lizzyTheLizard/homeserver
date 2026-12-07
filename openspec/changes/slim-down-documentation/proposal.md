# Proposal

## Why

The documentation has grown into duplicates that drift apart. The root `README.md` (157 lines) holds the Wichteln walkthrough, an environment table, an architecture section, the test setup and the dev-machine access details, all of which `AGENTS.md`, `infrastructure/README.md` or the specs repeat. No service has a README of its own, `AGENTS.md` re-explains each service, and `openspec/config.yaml` carries long prose that repeats the workflow described in `AGENTS.md`. A change such as the opencode setup then has to update the same fact in several places.

## What Changes

- Slim the root `README.md` down to a short entry point: what the project is, a table of the services linking to their READMEs, how to start developing, the most used commands, the documentation map and the license. Everything else moves out or is dropped.
- Add a `README.md` to each service (`services/web`, `services/wichteln`, `services/backup`, `services/dev-machine`) that documents only what is specific to it and not obvious from the code. Most of it is moved from the root README, not newly written.
- Describe in the root README how developers work with opencode and the OpenSpec lifecycle (moved out of `AGENTS.md`, which keeps only the agent rules).
- Slim `AGENTS.md` to what an agent needs in every session: commands it cannot guess, the workflow in a few lines, the non-obvious architecture rules and the conventions. Service descriptions are replaced by links to the service READMEs.
- Shorten `openspec/config.yaml` to the rules the OpenSpec workflows really need injected (worktree and branch invariant, commit trailers, pull request format, archive and follow-up rules). Duplicated prose is removed; nothing that is only explanatory stays.
- Shorten `infrastructure/README.md` to an explanation of how the infrastructure works, in the style of the service READMEs (components, how they are reached, persistent state, deployment in a few sentences).
- Move all how-to material out of it into a new `infrastructure/manual.md` (synced to the server with the rest of `infrastructure/`): starting and stopping, creating and renewing certificates, backups and restore, tokens and passwords, the dev machine bootstrap, a collected "Quirks" section and a new "Disk space" section (check disk usage on Linux, check what Docker uses, prune what is not needed).
- Remove `services/web/db/README.md` and fold its migration rules into `services/web/README.md`; `services/wichteln/README.md` links to them, because Wichteln has its own runner with the same rules.

No behavior of any service, pipeline or workflow changes.

## Capabilities

### New Capabilities

### Modified Capabilities

No spec-level behavior changes (documentation only), so the change sets `skip_specs: true`.

## Impact

- `README.md`, `AGENTS.md`, `openspec/config.yaml`
- New: `services/web/README.md`, `services/wichteln/README.md`, `services/backup/README.md`, `services/dev-machine/README.md`
- `infrastructure/README.md` (shortened), new `infrastructure/manual.md`, removed `services/web/db/README.md`
- `infrastructure/env.example` (comments shortened, variables unchanged) and every link to a moved section
- The rules in `openspec/config.yaml` stay equivalent, so existing specs (`workflow`, `ci/change-guard`) remain true.
