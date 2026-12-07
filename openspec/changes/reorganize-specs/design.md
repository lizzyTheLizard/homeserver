# Design

## Context

OpenSpec has no "move" operation. A delta change can only add, modify, remove or rename requirements within a capability path, so a move is expressed as REMOVED entries at the old path plus ADDED entries (with a `## Purpose`) at the new one. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:** five fixed categories; specs that match the code; the rules written where agents read them.

**Non-Goals:** fixing code or docs bugs found during the audit; flattening `web/*` sub-specs; changing the OpenSpec schema.

## Decisions

- **Audit method.** Four parallel audits (web-core, web-apps, services, infra) read each requirement against the code. Verdicts per requirement (KEEP / MODIFY / MERGE / REMOVE) with evidence are in `audit/*.md`. Review that table first; the delta files follow from it.
- **Merges.** MODIFIED blocks must keep every scenario name (validator), so some near-duplicate scenarios stay where a merge would need a remove-and-add. Listed in `audit/services.md`.
- **Coding conventions.** Relevant ones go into `infrastructure/dev-process` (lint/format, web structure, test layout); pure style rules were removed from product specs. The web structure rule keeps "CSS only in module files" although some components still use inline styles (see follow-ups).
- **Documenting categories.** Three places: the `dev-process` requirement "Specs use only the defined capability categories", a `specs` rule in `openspec/config.yaml` (injected into the specs artifact instructions), and `AGENTS.md` plus `openspec/specs/README.md`. Draft rule text for config.yaml:
  - Every capability lives in exactly one of five top-level categories: `web`, `wichteln`, `backup`, `dev-machine`, `infrastructure`; the first four are the services, everything else is `infrastructure`; never introduce another category.
  - `wichteln`, `backup`, `dev-machine` have no sub-categories; `web` has `admin`, `cash`, `coeditor`, `startpage` (may nest further); `infrastructure` has `pipeline`, `deployment`, `reverse-proxy`, `app`, `dev-process`. If nothing fits, use the closest and ask the user.
  - Specs describe observable behaviour, remove requirements that no longer hold, and `openspec/specs/README.md` is updated whenever capabilities are added, moved or removed.
- **Old `infrastructure/spec.md`.** The path becomes a pure category folder. The change sets `retire_capabilities: true` in `.openspec.yaml`, so syncing deletes the capabilities whose requirements are all removed (`infrastructure` as a spec, `pipeline`, `ci/change-guard`, `workflow`) together with their folders.
- **Superseded workflow spec.** The old `workflow` spec said no pull request is opened at apply; `openspec/config.yaml` now opens a draft PR. The new `dev-process` spec follows the config.

## Risks / Trade-offs

- [Large diff, hard to review] → `audit/` tables summarize every decision; review those, not each delta.
- [A removed requirement was still wanted] → each REMOVED entry carries a reason; reviewers can reject on the PR.
- [Archive mishandles emptied capabilities] → verify with `openspec validate --specs --strict` after sync, the `retire_capabilities` flag handles the emptied capabilities.

## Follow-ups found by the audit (not fixed here)

- Backup docs claim it never uploads in dev, but the code only fails at the token request.
- `services/wichteln/README.md` describes the old account model; `web/cash/CASH.md` misstates `CURRENT`.
- `infrastructure/nginx/nginx-bootstrap.conf` is unused; `infrastructure/README.md` component table is stale.
- Possible cash bugs: `close()` always writes one closing; one-sided Vormonat check; whitespace-only names and unvalidated dates accepted.
- Inline styles in several cash components contradict the CSS convention.

## Open Questions

- Whether chat-input behaviour shared with CoEditor should move into `web/spec.md`.
- Whether the shared migration/pool requirements in `web/spec.md` should move to `infrastructure/app`.
