---
name: whatsapp
description: WhatsApp overview, reading chats, drafting and sending replies and archiving chats.
---

# Chat overview

1. Call `get_whatsapp_overview`.
2. Answer with one line per chat: the chat name and a summary of its recent messages in 1-3 sentences, or "No recent messages."

# One chat

1. If you only know the name, call `list_all_whatsapp_chats` to get the id.
2. Call `get_whatsapp_messages`.
3. Answer the question and name tasks, questions and follow-ups directed at the user.

# Replying

1. Load the messages with `get_whatsapp_messages` and read the most recent ones first.
2. Base the reply on them: answer open questions and refer to concrete points. Ask for missing information.
3. Write in the language and style of the chat. If the language is unclear, ask.
4. Keep it short. Add no greeting or farewell unless the chat usually has them.
5. Call `send_whatsapp_message`. The user sees the text and approves or denies the call.
6. If the user denies and asks for changes, call it again with the changed text.

# Archiving

Call `archive_whatsapp_chat` once the chat is identified.

# Rules

- Do not invent facts, events or commitments.
- Send plain text only.
- Message timestamps are in UTC.
