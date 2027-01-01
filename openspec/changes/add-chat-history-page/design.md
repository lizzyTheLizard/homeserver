# Design

## Context

Chats are rows of `assistant_chat` (`id`, `owner_email`, `messages` JSON, `created_at`, `updated_at`), accessed through `assistant/_data/Message.ts`. `updated_at` is set whenever messages are saved. Opening `/assistant/chat` inserts an empty row, so the table holds many chats without content. The web application has no job scheduler. `coeditor/history` is an existing page of the same shape.

## Goals / Non-Goals

**Goals:** reuse the existing chat page, `DataTable` and server-action pattern without a schema change.

**Non-Goals:** renaming chats, generated titles, search in message contents, paging, storing start page chats.

## Decisions

- **Route `assistant/history`** with `page.tsx`, `server.ts` (`loadHistory`) and `loading.tsx`, following `coeditor/history`. A sidebar inside the chat page was not chosen: the request asks for a page.
- **Title derived when listing**, from the first `user` message's text, whitespace collapsed and cut to 100 characters. The history returns only `id`, `title` and `updated_at`, never the messages. Alternative: a `title` column, which needs a migration and backfill for no visible difference at this size.
- **Empty chats are filtered out, not prevented.** A chat without a `user` message is kept but not listed. Creating the row on the first message would change the chat's address and API flow.
- **The 30 days are a filter of the list query only**, on `updated_at`. `findMessages`, the chat page and the API stay unchanged and nothing is purged.

## Risks / Trade-offs

- [Chats, including their mail and WhatsApp content, stay stored indefinitely] → intended.
- [Listing reads every message of the chats in the window] → bounded by the 30 days; add a title column if it gets slow.
