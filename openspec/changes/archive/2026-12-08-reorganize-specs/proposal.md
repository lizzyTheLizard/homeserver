# Proposal

## Why

The specs have grown organically: capabilities such as `pipeline`, `ci/change-guard`, `workflow` and `infrastructure` sit beside the services without a rule for where something belongs, several requirements are stale or false against the code, near-duplicates exist, and behaviour the code implements is undescribed. Agents also have no documented list of allowed categories, so new ones can appear at will.

## What Changes

- Reorganize `openspec/specs/` into exactly five top-level categories: `web`, `wichteln`, `backup`, `dev-machine`, `infrastructure`. `web` keeps its existing sub-structure; `infrastructure` gets `pipeline`, `deployment`, `reverse-proxy`, `app` and `dev-process`.
- Move the old `infrastructure`, `pipeline`, `ci/change-guard` and `workflow` specs into the new `infrastructure/*` capabilities (REMOVED at the old path, ADDED at the new one), splitting by topic.
- Audit every requirement against the code: modify the outdated, remove the obsolete or false, merge duplicates (see `audit/` for the per-requirement table).
- Add requirements for implemented behaviour that was not described yet (e.g. sign-in, installable app, migrations, invite links, CAA records, change-guard tests).
- Document the categories: a new `infrastructure/dev-process` requirement, a `specs` rule in `openspec/config.yaml` (injected into every spec-writing agent), the `AGENTS.md` pointer and an updated `openspec/specs/README.md`.
- Coding conventions that are still relevant (lint/format, web structure, test layout) move from `AGENTS.md`-only knowledge into `infrastructure/dev-process`; style rules are removed from the product specs.
- Delete empty leftovers of the removed capability folders after sync.

## Capabilities

### New Capabilities
- `infrastructure/pipeline`: GitHub pipeline, change detection, tests, image build, publish, deploy, Quality Gate, PR guard.
- `infrastructure/deployment`: the docker-compose stack, images, volumes, healthchecks, dev services.
- `infrastructure/reverse-proxy`: nginx, Caddy, bind9 DNS and TLS.
- `infrastructure/app`: database and migrations, WAHA and other backing services.
- `infrastructure/dev-process`: change process, spec categories, coding conventions.

### Modified Capabilities
- `web`, `web/admin`, `web/cash`, `web/cash/accounts`, `web/cash/closing`, `web/cash/reports`, `web/cash/transactions`: corrected, trimmed, extended.
- `web/coeditor/editor`, `web/coeditor/settings`, `web/startpage`, `web/startpage/assistant`, `web/startpage/favorites`, `web/startpage/microsoft`, `web/startpage/whatsapp`: corrected, merged, extended.
- `wichteln`, `backup`, `dev-machine`: corrected, merged, extended.
- `infrastructure`, `pipeline`, `ci/change-guard`, `workflow`: all requirements removed (moved to the new paths above).

## Impact

- Only `openspec/` (specs, README index), `openspec/config.yaml` and `AGENTS.md` change; no application code.
- Several findings in the audit are code or doc bugs, not spec changes; they are listed in `design.md` as follow-ups and are not fixed here.
