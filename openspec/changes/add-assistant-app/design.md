# Design

## Context

See `proposal.md`. Relevant current state:

- The start page chat (`/`) posts to `startpage/assistant/chat/route.ts`, keeps conversations in memory and confirms changes only through skill instructions.
- Tools (`startpage/assistant/_tools`) use integrations in `startpage/{microsoft,whatsapp}/_external` and `startpage/assistant/_external`; the greeting (`initial.ts`) uses the same integrations directly.
- `ai` is 7.1.23. In v7, approval is set with `toolApproval` on `streamText`; `needsApproval` on a tool is deprecated. See `node_modules/ai/docs/04-ai-sdk-ui` (message persistence, tool usage).
- Applications are granted at sign-in (`shared/auth/{claims,auth}.ts`).

## Goals / Non-Goals

**Goals:** one-way dependency `startpage` → `assistant`; server-owned chat history; approval that cannot be bypassed by the browser.

**Non-Goals:** changing how the start page chat or its skills behave; resumable streams; trimming long histories; chat management.

## Decisions

### Layout

```
app/assistant/
  page.tsx                      redirect to /assistant/chat
  chat/page.tsx                 create chat, redirect
  chat/[chatId]/{page,server}.tsx/ts, _components/   load chat, useChat container
  chat/api/route.ts             POST stream
  chat/{_helper,systemPrompt,tools}     message helpers, tool registry, system prompt, approval policy
  _external/                    all clients of external services, flat (moved), see below
  microsoft/{page,server,callback,_components,_graph,_tools}      _graph: mail, todo, calendar, status
  whatsapp/{page,server,_components,_tools}
  _tools/                       weather and geolocation tools, location (flat)
```

Files move with `git mv` together with their tests.

`app/assistant/_external` holds the clients of external services: `groq.ts`, `openmeteo.ts`, `openstreetmap.ts`, `microsoft-graph.ts` (today `graph.ts`) and `waha.ts` (today `whatsapp.ts`). What these two themselves import moves along, so `_external` does not depend on an area folder. As the folder is flat, those files get specific names: `data.ts` → `microsoft-token.ts`, `problems.ts` → `microsoft-problems.ts`, `types.ts` → `waha-types.ts`. The mail, todo, calendar and status logic built on Graph stays in `microsoft/_graph`. Weather and geolocation share one flat `_tools` folder without subfolders: the two tool files and `location.ts`. The clients they use, `openmeteo.ts` and `openstreetmap.ts`, go into `app/assistant/_external`. Skills, their loader, the greeting and the NDJSON protocol stay in `startpage`. The start page's `send()` stays in the moved `groq.ts`, so model settings exist once.

### Approval lives on the endpoint, not on the tools

The new route passes `toolApproval` with `'user-approval'` for `send_outlook_mail`, `archive_outlook_mail`, `archive_outlook_mails_from_sender`, `create_todo_task`, `update_todo_task`, `complete_todo_task`, `create_calendar_event`, `send_whatsapp_message` and `archive_whatsapp_chat`. A test enumerates all tools and requires each to be listed as reading or changing, so a new tool cannot slip through unapproved.

`needsApproval` on the tools was rejected: it is deprecated and would break the start page chat, which has no approval UI.

### The server owns the history

The client sends only `{ chatId, location, message }` for a new user message, or `{ chatId, location, approvals: [{ approvalId, approved }] }`. The route loads the stored chat and appends the message or applies the decisions to the pending parts. It never takes assistant messages or tool input from the browser. A new message while approvals are pending marks those calls as denied before it is appended; the browser applies the same to its copy. The documented variant of sending back the whole last message was rejected for that reason.

The history is checked with `validateUIMessages`. A stored chat that no longer validates (changed tool schema) is answered with an error and left untouched rather than silently emptied.

### Persistence

One table `assistant_chat (id TEXT PRIMARY KEY, owner_email TEXT, messages JSON, created_at, updated_at)`. `JSON`, not `JSONB`, keeps key order as the AI SDK docs advise. A message table was rejected: chats are always read and written whole.

The route saves the user message before calling the model, saves everything in `onEnd`, calls `consumeStream()` so a closed tab does not lose the answer, and uses server-generated message IDs. Approval decisions are saved before the tool runs, so a repeated request finds nothing pending. An in-memory set of busy chat IDs gives the 409; there is a single web process. Creating a chat logs an INFO event; saving messages does not.

### Chat UI

`useChat` from `@ai-sdk/react` with `DefaultChatTransport`, `prepareSendMessagesRequest`, the `x-requested-with` header (so an expired session yields 401) and `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses`. The container lives beside the page; `ChatMessageList`, `ChatMessageBubble`, `ChatToolCall` and `ChatInput` in `app/assistant/chat/[chatId]/_components` are presentational; `ChatToolCall` takes the AI SDK tool part and derives what it shows, the others take plain props. New names keep the existing `Ai*` components untouched. No history recall, chips or editable blocks.

### System prompt

A new short prompt as a TypeScript string (plain text answers, date, location, do not retry denied calls). No file read, so `next.config.ts` needs no new trace entry. It does not ask for confirmation in text; the approval UI does that.

### Access

`ASSISTANT_GROUP = 'assistant'` grants the application key `assistant`. Assistant pages, server actions, the chat route and the Microsoft callback check `assistant`. The start page route keeps checking `startpage`, and the `startpage` key stays in the session; only its navigation entry is removed.

## Risks / Trade-offs

- A user without the role can still use data through the start page chat, and cannot reconnect Microsoft or WhatsApp there → accepted by the user.
- Every visit of `/assistant/chat` stores an empty chat → accepted as requested; the page has a loading boundary so link prefetch does not create any.
- Long chats with large tool results can exceed model limits → the error is shown; the user opens a new chat.
- Without skills, the model may behave less well than the start page chat → tool descriptions and the prompt cover it.
- Dropping the favorites table is irreversible → confirmed; only retained database backups still hold the data.
- Running the new migrations against the shared dev database makes older checkouts refuse to start → expected until the change is merged.

## Migration Plan

1. Before merging: create the VoidAuth group `assistant` and assign it; add `/assistant/microsoft/callback` redirect addresses (production and development) to the Entra app registration.
2. Merge. Migrations `190_assistant_chat.sql` and `200_drop_favorites.sql` run on first database use.
3. Sign out and in again.

Rollback: migrations are append-only and a removed one aborts startup, so roll back by reverting code while keeping both migration files. The favorites data comes back only from a backup.
