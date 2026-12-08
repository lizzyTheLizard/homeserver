# Tasks

## 1. Specs

- [x] 1.1 Review `audit/*.md` and adjust any delta under `specs/` the review disagrees with; verify `openspec validate reorganize-specs --strict` passes
- [x] 1.2 Sync the delta specs into `openspec/specs/` and verify with `openspec validate --specs --strict` that every capability is valid
- [x] 1.3 Delete leftover empty spec folders/files of the removed capabilities (`pipeline`, `ci`, `workflow`, `infrastructure/spec.md`) and verify `find openspec/specs -name spec.md` lists only paths in the five categories

## 2. Documenting the categories

- [x] 2.1 Add the `specs` rules from design.md to `rules:` in `openspec/config.yaml` and verify `openspec instructions specs --change reorganize-specs --json` includes them
- [x] 2.2 Replace "mirror the repo structure" in `AGENTS.md` with the five categories and a pointer to `openspec/specs/README.md`; verify the text matches the `dev-process` spec
- [x] 2.3 Rewrite `openspec/specs/README.md` as the index of the five categories and their sub-capabilities (drop the stale wichteln in-flight note); verify every link resolves to an existing spec file
- [x] 2.4 Fix links to removed specs (e.g. `infrastructure/README.md` → `openspec/specs/pipeline/spec.md`); verify with `grep -r "specs/pipeline\|specs/workflow\|ci/change-guard" --exclude-dir=archive --exclude-dir=changes --exclude-dir=node_modules .` returning nothing

## 3. Final checks

- [x] 3.1 Run `pnpm lint:ci` and `openspec validate --all --strict`; verify both pass

## Workflow follow-up

- Archive the change after the review is done.
