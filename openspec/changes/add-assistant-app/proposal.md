# Proposal

## Why

The start page mixes a landing page, favorites, personal-data pages and a chat whose conversations are lost after a few minutes. The assistant features become an application of their own, with its own access role and a chat that is stored, runs tools with explicit approval and works on desktop and mobile.

## What Changes

- **BREAKING** Favorites are removed, including the database table. All saved favorites are permanently deleted (confirmed by the user).
- New application "Assistant" at `/assistant`, granted only to members of the new VoidAuth group `assistant` (in addition to `web`).
- **BREAKING** The Microsoft and WhatsApp pages move from `/startpage/...` to `/assistant/...`, together with their specs. Old addresses are not redirected.
- **BREAKING** The Microsoft sign-in callback address becomes `/assistant/microsoft/callback` and must be registered in Entra.
- New main page of the application: a chat built on AI SDK UI, one address per chat, chats and messages stored in the database.
- The Microsoft, WhatsApp, weather and geolocation tools are server-side tools owned by the assistant application. The new chat asks for approval before every tool that sends, creates, changes or archives something.
- New, simplified presentational chat components in `app/assistant/chat/[chatId]/_components`, with stories. The existing components stay unchanged.
- The start page chat stays as it is for every user and uses the tools and integrations of the assistant application (confirmed: no role check there). Nothing in the assistant application refers to start page code.
- The StartPage entry leaves the header navigation, as it has no pages of its own any more; the start page stays at `/`.

Not part of this change: a list, renaming or deletion of stored chats, a greeting or suggested next actions in the new chat, Markdown rendering, and the existing skills.

## Capabilities

The category `web/assistant` is new. It is requested explicitly ("move the specs to web/assistant"), so it is added to `openspec/specs/README.md`.

### New Capabilities

- `web/assistant`: the assistant application, its pages and who may use it.
- `web/assistant/chat`: the stored chat, its tools, tool approval and presentation.
- `web/assistant/microsoft`: moved from `web/startpage/microsoft`.
- `web/assistant/whatsapp`: moved from `web/startpage/whatsapp`.

### Modified Capabilities

- `web`: the new application grant and header links, chat messages as a data change, the scope of the event log and of the shared chat input.
- `web/startpage/assistant`: tools come from the assistant application; the WhatsApp message window moves to `web/assistant/chat`.
- `web/startpage/favorites`: retired.
- `web/startpage/microsoft`: retired (moved).
- `web/startpage/whatsapp`: retired (moved).
- `infrastructure/app`: the new group `assistant`.

## Impact

- Code: `services/web/app/{assistant,startpage,shared}`, `shared/auth`, `shared/Application.ts`, `proxy`-independent route handlers.
- Database: new table for chats, favorites table dropped (two migrations).
- Dependencies: adds `@ai-sdk/react`.
- Operations, **before the merge** (a merge deploys): create the group `assistant` in VoidAuth and assign it; register the new redirect addresses in Entra. Signed-in users must sign in again to get the application.
- Docs: `services/web/README.md`, `README.md`, `AGENTS.md`, `infrastructure/manual.md`.
