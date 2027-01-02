# Proposal

## Why

WhatsApp chats show raw IDs instead of people's names, most visibly for senders WhatsApp identifies by a hidden ID (LID). A failed message load is also invisible to the user.

## What Changes

- Messages are named after the sender's contact (saved name, else push name), resolving LIDs to the phone number first.
- Without a contact name, the name sent with the message is used, else the number without its WhatsApp suffix.
- The user's own messages keep the sender name "Me".
- A failed message load is shown in the chat panel.
- The WAHA request timeout rises from 30 to 40 seconds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/assistant/whatsapp`: how message senders are named, and that load failures are shown.

## Impact

- `services/web/app/assistant/_external/waha.ts` and `waha-types.ts`.
- `services/web/app/assistant/whatsapp/` (`server.ts`, `WhatsAppSidebar.tsx`).
- Loading a chat's messages additionally reads WAHA's contacts and LID mappings. The assistant's chat overview does so once per unarchived chat.
