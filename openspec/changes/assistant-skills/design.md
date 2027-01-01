# Design

## Context

See `proposal.md`. Relevant current state:

- `assistant/chat/api/route.ts` builds the system prompt (`systemPrompt(location)`) and the tools (`createChatTools(user)`) anew on every request, and validates the stored history against those tools.
- `tools.tests.ts` requires every chat tool to be classified as reading or changing.
- The start page has its own skills (folders with `SKILL.md`, one tool per skill). The assistant application never imports start page code.
- The shared `Sidebar` hides save and delete when no handler is given. Its width is `--sidebar-width`.

## Goals / Non-Goals

**Goals:** one skill format for system and user skills; skill changes take effect on the next message; no change to the start page.

**Non-Goals:** versioning, per-skill enable/disable, tool restrictions per skill.

## Decisions

### Storage

- System skills: `app/assistant/_skills/<name>.md` with `name` and `description` frontmatter and the instructions below, read from disk by `_data/systemSkills.ts`. A malformed file throws; a test loads all of them, so this fails in CI and not at runtime. `next.config.ts` gets an `outputFileTracingIncludes` entry for `/assistant/**`. Markdown files were preferred over TypeScript strings because they are what the user edits in code and match the `SKILL.md` format of the AI SDK example.
- User skills: table `assistant_skill (id TEXT PRIMARY KEY, owner_email, name, description, content, created_at, updated_at, UNIQUE (owner_email, name))`, access in `_data/Skill.ts`. Name and description are columns, not frontmatter.

### Offering and loading

- A single tool `load_skill({ name })` in `_tools/skill-tools.ts`, listed in `READING_TOOLS`. One tool per skill (as on the start page) was rejected: stored chats would call tools that vanish when a skill is deleted and fail validation. For the same reason `name` is a plain string, not an enum.
- The route loads the skill list (system first, then the user's without shadowed names) before building the prompt, and passes it to `systemPrompt(location, skills)`. Each entry is one line `- name: description`, followed by the rule to load a matching skill before answering or calling other tools. Descriptions are validated as single lines, so they cannot break the list.
- `load_skill` reads the content when called: system skill first, else the user's skill by `owner_email` and name; otherwise it throws, which shows as a failed tool call.

### Page

`assistant/skills/{page.tsx,server.ts,server.tests.ts,loading.tsx,_components}`, following the CoEditor settings page: two tables, the sidebar for one skill, actions `loadSkills`, `saveSkill`, `deleteSkill` checking the `assistant` application, zod validation, `logEvent` on save and delete. System skill contents come with `loadSkills`; there are few.

### Editor

`@mdxeditor/editor` in one client component in `app/shared/_components`, loaded with `next/dynamic` and `ssr: false`, with plugins for headings, lists, quotes, links, code blocks, thematic breaks, markdown shortcuts, a small toolbar and `diffSourcePlugin` (source mode).

- `suppressHtmlProcessing` is set and HTML syntax is disabled, as skill texts contain placeholders such as `<name>`. Source mode is the way out when rich text cannot parse a document.
- The editor has stories for the editable and read-only state. No test renders the system skills in it, and the Skills components have no stories.
- The same component with `readOnly` shows system skills.
- It is remounted per opened skill (`key`), because the editor reads its value only once.
- The sidebar is made wider on desktop for this page by overriding `--sidebar-width` in the page's CSS module.
- The library's stylesheet is imported in that component; it is the one exception to the CSS-modules convention.

### System skill content

Rewritten from the start page's skills: plain text output, no next-action sections, no `input` blocks, change tools are called directly because the approval UI confirms them (drafting rules such as language and no invented facts stay). The weather skill's three files become one.

## Risks / Trade-offs

- The five skills now exist twice and can drift → accepted; the start page stays unchanged.
- The model may not load a matching skill → firm rule in the prompt; adjust wording after trying it.
- MDXEditor normalizes Markdown when saving (bullet characters, escapes) → accepted, it stays equivalent.
- MDXEditor is large → loaded only when the sidebar shows a skill.
- Every user skill lengthens the prompt → limits on description and content; no limit on the number for now.

## Migration Plan

Migration `210_assistant_skill.sql` runs on first database use. Rollback by reverting the code and keeping the migration file.
