# Tasks

## 1. Chat data

- [x] 1.1 In `app/assistant/_data/Message.ts` add listing of a user's chats (id, title, updated_at), limited to the last 30 days; verify with new cases in `Message.tests.ts` for ordering, ownership, title, empty chats and the 30-day limit, including that an older chat stays stored and readable

## 2. History page

- [x] 2.1 Add `app/assistant/history/server.ts` with `loadHistory`; verify with `server.tests.ts` covering listing, another user's chat and a session without the assistant application
- [x] 2.2 Add `page.tsx`, `loading.tsx` and `_components/History.tsx` with its CSS module: table and mobile list, row opens `/assistant/chat/<id>`; verify with a story whose interaction tests cover opening a chat on desktop and mobile
- [x] 2.3 Add the History link after Assistant in `app/shared/Application.ts` and update the Assistant row in `services/web/README.md`; verify the header shows the link in the assistant application

## 3. Integration

- [x] 3.1 Run `pnpm lint`, `pnpm test` and `pnpm build`, and in `pnpm dev` send a message, find the chat in the history, and continue it; verify all succeed
