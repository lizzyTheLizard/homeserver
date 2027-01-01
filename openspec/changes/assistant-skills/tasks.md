# Tasks

## 1. Skills data

- [x] 1.1 Add `db/210_assistant_skill.sql` and `app/assistant/_data/Skill.ts` (list, find by name, save, delete, all by owner); verify with tests against PGlite covering owner isolation and the unique name
- [x] 1.2 Write the five system skills in `app/assistant/_skills/` as described in design.md; verify each names only tools that exist in `createChatTools` (test)
- [x] 1.3 Add `app/assistant/_data/systemSkills.ts` and the trace entry in `next.config.ts`; verify with unit tests that all files parse with unique valid names and that `pnpm --filter @homeserver/web build` puts them into `.next/standalone`

## 2. Skills in the chat

- [x] 2.1 Add `app/assistant/_tools/skill-tools.ts` with `load_skill`, register it in `chat/tools.ts` as reading; verify with unit tests for system skill, own skill, foreign and unknown name, and that `tools.tests.ts` passes
- [x] 2.2 List the skills in `chat/systemPrompt.ts` and load them per request in `chat/api/route.ts`; verify with route tests that the prompt contains system and own skills, no foreign or shadowed ones, reflects a change, and that a history with a `load_skill` call of a deleted skill is still accepted

## 3. Skills page

- [x] 3.1 Add `app/assistant/skills/server.ts` with load, save and delete; verify with `server.tests.ts` covering the access check, every validation rule and owner isolation
- [x] 3.2 Add `@mdxeditor/editor` and the editor component (editable and read-only) in `app/shared/_components` with stories; verify the storybook tests render every system skill without a parse error
- [x] 3.3 Add the page, loading state and list and sidebar components, and the Skills link in `shared/Application.ts`; verify in the running app on desktop and mobile width: view a system skill, create, edit, reopen and delete an own skill, and see a validation message

## 4. Documentation and checks

- [x] 4.1 Describe skills (system skill files, user skills, `load_skill`) in `services/web/README.md`; verify the named paths exist
- [x] 4.2 Run `pnpm lint`, `pnpm test` and `pnpm build`, then ask the assistant chat a question matching a system skill and one matching an own skill; verify both load the skill
