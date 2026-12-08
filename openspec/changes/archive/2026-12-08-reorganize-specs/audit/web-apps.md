# Report: web-apps (coeditor + startpage)

Deltas written under `openspec/changes/reorganize-specs/specs/web/{coeditor/editor,coeditor/settings,startpage,startpage/assistant,startpage/favorites,startpage/microsoft,startpage/whatsapp}/spec.md`. `openspec validate --strict` reports no errors for these files. MODIFIED scenarios keep their original names, because the validator requires it.

## 1. Audit
**web/coeditor**: both requirements KEEP (`app/shared/Application.ts`, `auth.ts` "Everyone can access startpage and coeditor", owner_email filters in `_data/*`).

**web/coeditor/editor**
- Offers commands and input: MODIFY. Layout wording dropped (`Editor.tsx`).
- Requires complete context and text: MODIFY. Only the predefined actions are disabled for empty text; a custom command can be sent with empty text (`Editor.tsx` `actionsDisabled`).
- Parameter value must be supplied: KEEP (`server.ts createContextString`).
- Executing replaces text and saves: KEEP.
- Applies to selection: KEEP (`AiPort.getFullNewText`).
- Custom or predefined command: KEEP (`AiPort.mapToChatMessages`, zod enum).
- New discussion initialized: MODIFY. It triggers when the user leaves a parameter field (`initialize()` on blur).
- New starts fresh discussion: KEEP.
- Undo/redo client-side: MODIFY. Versions are recorded on textarea blur and after a command (`Editor.state.ts`).
- Opens discussion by id: KEEP (`loadEditorData`, `not-found.tsx`).

**web/coeditor/history**: all 5 KEEP (`history/server.ts`, `History.tsx`, shared DataTable with sort ASC → DESC → default, search).

**web/coeditor/settings**
- Profiles per language: KEEP (`Profile.ts`).
- Context templates: KEEP.
- Template parameters declared in text: MODIFY. An empty placeholder name is NOT rejected, since `Template.ts` only checks the part count and the type. The select scenario was wrong: the type decides the input (`EditorContext.tsx`).
- Two defaults: KEEP (`findTemplatesByOwner`).
- Sidebar with confirmed deletion: KEEP (`Sidebar.tsx`).

**web/startpage**
- Landing page: MODIFY. The "all applications entry" belongs to other applications' headers (`Header.tsx`).
- Current time and date: MODIFY. The locale is hard-coded de-AT (`Clock.tsx`).
- Opens the assistant chat: MODIFY. The location comes from localStorage, with a fixed fallback (Bern), not a configured one (`_helper/location.ts`).
- Edited text block: KEEP.
- Offers favorites/Microsoft/WhatsApp tabs: KEEP (`Application.ts`).
- Access requires startpage app: KEEP.
- Multi-line input, Enter sends, auto-grow (12rem), arrow history: KEEP (`shared/_components/chat/AiChatInput.tsx`; this input is shared with CoEditor).
- Send button: MODIFY. "Input disabled while not ready" is merged into it.
- Input disabled while not ready: MERGE into the send button, REMOVED.
- Failed chat request: MODIFY. Stall timeout is 15 s (`AiChatConnection.ts`).
- Discarded conversation restart: MODIFY. Also covers a failed start and the always-present Restart button.

**web/startpage/assistant**
- HTTP chat endpoint (401/403/400): KEEP (`chat/route.ts`).
- Conversations in memory (5 min TTL, 410/409): KEEP (`conversations.ts`).
- Streams answers: KEEP (`chatStream.ts`).
- Opening greeting and summary: MODIFY. It reports the number of unarchived WhatsApp chats, not unread ones. Added the WhatsApp-not-connected scenario and the ~30 s Microsoft wait (`initial.ts`).
- Next actions: KEEP (`assistant.ts`).
- Skill loading: KEEP (`skills-tools.ts`).
- Uses services through tools: KEEP.
- Plain text only, no rewriting of WhatsApp messages: KEEP (`whatsapp-tools.ts`).
- Reply drafts grounded in recent messages (24 h / 7 d / 30 d): KEEP (`filterRecentMessages`).
- Send only after approval: KEEP (SKILL.md; the tool does not enforce it).
- Drafts mirror language, no greeting: KEEP.
- Bounded limits: KEEP (`groq.ts`: 10 steps, 2048 tokens).

**web/startpage/favorites**
- Ordered named link: KEEP.
- Listed by position and name: MODIFY. The position column matches by prefix in search (`DataTableColumnBuilders`).
- Input validated: KEEP.
- Created, edited, deleted: KEEP.
- Next free position: MODIFY. An empty list gives 1, not "first position" (`FavoritesContent.tsx` reduce starts at 0).
- Own favorites only: KEEP.

**web/startpage/microsoft**
- Read and changed in the web app: MODIFY. Stale "assistant" wording removed; added the token refresh (60 s before expiry) scenario (`graph.ts`).
- Shown once all three connected: MODIFY. Tasks exclude completed ones; mail also shows read and focus flags.
- Connecting state: KEEP.
- Mail details sidebar: KEEP.
- Connect and disconnect: KEEP.
- Calendars without owner: KEEP (`calendar.ts` transform).

**web/startpage/whatsapp**
- QR pairing: KEEP.
- Lists chats: KEEP.
- Chat opens, reply, archive: KEEP.
- Page follows status: MODIFY. The "sync" action no longer exists.
- Reaches WhatsApp from web app: MODIFY. Added the browser-never-sees-the-key scenario (moved from the removed requirement).
- Own WAHA session: MODIFY. A stopped or failed session is started or restarted (`startWhatsapp`); the name is a hash of the email.
- Status mapping: KEEP.
- Read live from WAHA: MODIFY. Dropped the "same data shapes as before the change" phrase; `status@broadcast`, empty-id chats and empty-text messages are filtered.
- Send/archive/disconnect: MODIFY. Disconnect logs out AND deletes the session.
- WAHA only reachable with API key: REMOVE. Container/network concern, goes to infrastructure/app.
- Page offers a disconnect: REMOVE/MERGE. Duplicate of the disconnect scenario; the "no full sync" clause is trivia.

## 2. New specs / added requirements
No new spec paths. New ADDED requirements in existing specs:
- web/coeditor/editor: "A new discussion with a blank context starts empty" (`server.ts isNewRequestWithoutContext`).
- web/startpage/assistant: "The assistant can change the user's data through tools" (send/archive mail, create event, task create/update/complete, WhatsApp send/archive).
- web/startpage/assistant: "The assistant formats its answers consistently" (system.md instructions).
- web/startpage/microsoft: "Microsoft data is kept current while in use" (in-memory workers, 15 s delta polling, 5 min idle drop).

## 3. DEV-PROCESS CANDIDATES
None. My specs contained only behaviour contracts; no coding-style or workflow rules.

## 4. Uncertain / for the user
- WAHA "only reachable with its API key / not published through the public entrypoint" was removed from whatsapp. Please make sure the infrastructure/app agent writes it; I did not verify the compose and nginx side.
- Shared chat-input behaviour (Enter, arrow history, auto-grow) lives in `app/shared/_components/chat` and is also used by CoEditor, but stays in web/startpage. It could move to web/spec.md.
- The assistant's WhatsApp/email "ask for approval first" rules are only model instructions. The tools send without a check; the spec states this explicitly.
