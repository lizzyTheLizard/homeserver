# Proposal

## Why

The assistant application's chat has only tool descriptions and a short prompt to work from, so recurring tasks (mail overview, drafting replies, weather reports) behave inconsistently, and users cannot teach it their own. Skills give it instructions that are loaded only when a request needs them.

## What Changes

- The assistant chat gets skills: the system prompt lists the name and description of every available skill, and a `load_skill` tool returns the instructions of one of them.
- System skills are defined in the source code, one Markdown file each: calendar, email, todo, weather and whatsapp, taken over from the start page chat and adapted to the assistant chat (plain text, approval buttons instead of asking for confirmation in text, no suggested next actions).
- New page "Skills" in the assistant application, listing system skills and the user's own skills.
- Users create, edit and delete their own skills; system skills can only be viewed. Name and description are separate fields, the instructions are one Markdown document edited with MDXEditor in the sidebar.

Assumptions: user skills are private to their owner; a skill name is unique for a user and cannot be the name of a system skill.

Not part of this change: the start page chat and its skills (unchanged, so the five skills exist in two variants afterwards), skills with several files or scripts, uploading skills to a model provider (the linked AI SDK `uploadSkill` supports Anthropic and OpenAI, not the Groq model in use), sharing or importing skills, and copying a system skill.

## Capabilities

No new capability: `openspec/specs/README.md` has no sub-category for skills and none may be added.

### New Capabilities

None.

### Modified Capabilities

- `web/assistant`: the Skills page and the management of system and user skills.
- `web/assistant/chat`: the chat offers skills and loads them on demand.
- `web`: the header links of the assistant application include Skills.

## Impact

- Code: `services/web/app/assistant/{skills,_data,_tools,chat}`, `shared/Application.ts`, `next.config.ts` (the skill files must be in the standalone trace).
- Database: one new table for user skills (migration `210`).
- Dependencies: adds `@mdxeditor/editor`.
- Docs: `services/web/README.md`.
