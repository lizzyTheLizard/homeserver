# Proposal

## Why

The assistant application stores every chat under its own address, but nothing lists them, so a past chat can only be reopened by remembering its address or through the browser history. Stored chats can also hold mail, calendar and WhatsApp content.

## What Changes

- A new page `/assistant/history` lists the user's own chats, newest activity first, and opens the selected one, where it can be continued.
- Only chats containing a message of the user and active within the last 30 days are listed. Older chats are kept and still open at their address.
- The assistant application's header gains a History link.

Not included: the chat on the start page stays temporary and does not appear in the history.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/assistant/chat`: adds the history of chats.
- `web/assistant`: the application also offers a History page.
- `web`: the header links of the assistant application include History.

## Impact

- `services/web/app/assistant/`: new `history/` route; chat data access in `_data/Message.ts`.
- `services/web/app/shared/Application.ts`: header link.
- `services/web/README.md`: application overview.
- No database migration and no new dependency.
