# Tasks

All paths are relative to `services/web` unless stated otherwise.

## 1. Favorites removal

- [x] 1.1 Delete `app/startpage/favorites`, `app/startpage/_data/Favorite.ts`, the Favorites header link and references in stories; verify `grep -ri favorit app` finds nothing
- [x] 1.2 Add `db/200_drop_favorites.sql` (`DROP TABLE user_favorite`); verify the integration tests run with all migrations

## 2. Access role and navigation

- [x] 2.1 Grant application `assistant` to members of the group `assistant` in `shared/auth/{claims,auth}.ts`; verify with tests in `claims.tests.ts` for member and non-member
- [x] 2.2 In `shared/Application.ts` add the Assistant application (Assistant, WhatsApp, Microsoft) and remove the StartPage entry, with a matching icon; keep the `startpage` session grant; update the Header stories and verify they pass
- [x] 2.3 Document the group in `infrastructure/manual.md` (repository root); verify it is listed there

## 3. Move integrations and tools to the assistant application

- [x] 3.1 `git mv` the Microsoft area to `app/assistant/microsoft` with its tools in `_tools` and `graph.ts` (as `microsoft-graph.ts`), its token storage (`microsoft-token.ts`) and `microsoft-problems.ts` in `app/assistant/_external`, require `assistant` in pages, actions and callback, and change the callback path; verify its tests pass, including refusal without the role
- [x] 3.2 Move the WhatsApp area to `app/assistant/whatsapp` the same way, with the WAHA client `whatsapp.ts` (as `waha.ts`) and its types (as `waha-types.ts`) in `app/assistant/_external`; verify its tests pass, including refusal without the role
- [x] 3.3 Move the weather and geolocation tools and `location.ts` flat into `app/assistant/_tools` (no subfolders), and `openmeteo.ts`, `openstreetmap.ts` and `groq.ts` to `app/assistant/_external`; verify their tests pass
- [x] 3.4 Point the start page chat, greeting and client at the new paths; verify the start page tests pass, the client still sends the location and `grep -r "app/startpage\|\.\./startpage" app/assistant` finds nothing

## 4. Chat backend

- [x] 4.1 Add `db/190_assistant_chat.sql` and a chat store (create, load by owner, save); verify with PGlite tests including a foreign and an unknown ID
- [x] 4.2 Add the tool registry, approval policy and system prompt in `app/assistant/chat`; verify a test classifies every registered tool as reading or changing
- [x] 4.3 Add `app/assistant/chat/api/route.ts` with `streamText`, `toolApproval`, validation and persistence; verify route tests with a mock model: stored answer, 401/403/404/409/400, approve, deny, altered and repeated approval, model failure keeps the user message, abandoned request still stores

## 5. Chat components

- [x] 5.1 Add `ChatInput` in `app/assistant/chat/[chatId]/_components` with CSS module and stories; verify interaction tests for Enter, modifier+Enter, empty and disabled
- [x] 5.2 Add `ChatMessageBubble` and `ChatToolCall` (running, done, failed, denied, approval with values) with stories; verify plain-text rendering, wrapping and approve/deny interaction tests
- [x] 5.3 Add `ChatMessageList` (scrolls, follows new content) with stories; verify stories for empty, working, error and long conversations

## 6. Chat pages

- [x] 6.1 Add `@ai-sdk/react` matching `ai` 7.1.23; verify `pnpm install` succeeds
- [x] 6.2 Add `app/assistant/page.tsx`, `chat/page.tsx` with loading boundary and `chat/[chatId]` with `server.ts` and `server.tests.ts`; verify tests for create, load, not found and missing role
- [x] 6.3 Add the `useChat` container wiring the components, transport body, location and approvals; verify in the running app: new chat redirects, reload keeps history, a WhatsApp send waits for approval, deny sends nothing
- [x] 6.4 Verify the chat at 390x844 and 1440x900 with Playwright screenshots: input visible, long chat scrolls, no horizontal scroll

## 7. Documentation and integration

- [x] 7.1 Update `services/web/README.md`, the root `README.md`, `AGENTS.md` (chat endpoint exception) and `openspec/specs/README.md` (add `web/assistant` with `chat`, `microsoft`, `whatsapp`; remove the three retired start page entries); verify no old `/startpage/{favorites,microsoft,whatsapp}` path is left outside `openspec/changes`
- [x] 7.2 Run `pnpm lint`, `pnpm test` and `pnpm build` and verify all pass

## 8. Messages while an approval is pending

- [x] 8.1 Let a new message deny the pending calls on the endpoint and in the chat page; verify a route test: nothing is executed, the message is answered and the old approval is refused

## 9. Empty chat

- [x] 9.1 Show that the assistant is ready while a chat has no messages; verify with a `ChatMessageList` story

## Workflow follow-up

- Before merging: create the VoidAuth group `assistant`, assign it, and register the Entra redirect addresses.
- At archive, the retired start page specs are removed (`retire_capabilities`); check that their folders are gone.
