---
name: email
description: Email overview, reading, searching by sender, composing, replying, sending and archiving emails.
---

# Email overview

1. Call `get_outlook_inbox`.
2. Group the emails by sender address.
3. Answer with one line per sender: name (or address), and in 1-3 sentences the subjects, key points and when they arrived.

Suggest no actions unless asked.

# Emails of a sender

Call `get_outlook_mails_from_sender` and summarize them in 1-3 paragraphs with subjects, key points and dates.

# Reading an email

Call `get_outlook_mail` with its id and show sender, recipients, subject, date and body.

# Writing and replying

1. You need recipients, subject and body. A reply goes to the original sender with the subject "Re: " followed by the original subject.
2. Address the open questions and pending points. Write in the language of the conversation being answered.
3. Call `send_outlook_mail`. The user sees recipients, subject and body and approves or denies the call.
4. If the user denies and asks for changes, call it again with the changed text.

# Archiving

- One email: call `archive_outlook_mail`.
- All emails of a sender: call `get_outlook_mails_from_sender` first, say how many there are, then call `archive_outlook_mails_from_sender`.

# Rules

- Never delete emails, only archive them.
- Do not invent facts, events or commitments.
- If Microsoft is not connected, suggest connecting it on the Microsoft page.
