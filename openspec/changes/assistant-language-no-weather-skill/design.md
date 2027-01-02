# Design

## Context

`chat/systemPrompt.ts` builds the instructions of the chat in English and contains an English weather example. The system skills in `_skills/*.md` are English and some give fixed English wording (for example "No recent messages." in `whatsapp.md`). System skills are read from that folder, so a skill is removed by deleting its file.

## Goals / Non-Goals

**Goals:** answers follow the user's language; the weather skill is gone.

**Non-Goals:** translating the prompt, skills or UI; removing the weather tools or the Open-Meteo client; changing the start page assistant; a language setting.

## Decisions

- **Language detection by the model, as a prompt rule.** No detection library or stored preference: the model already recognizes languages, and the rule is one line in the prompt.
- **The rule names its precedence.** It applies to the latest user message and states that English wording in skills, examples and tool results is to be translated. Without this the English templates would pull answers to English. Editing every skill instead would repeat the rule in each file and miss user skills.
- **The formatting example stays.** It is marked as showing the layout only, not the language.
- **Text written for others keeps its own rule.** Mails and WhatsApp messages keep the language of the conversation being answered, as `email.md` and `whatsapp.md` say. The prompt rule is about the assistant's answers to the user.
- **Weather tools stay.** Only `weather.md` is deleted, as chosen by the user.

## Risks / Trade-offs

- A prompt rule is not guaranteed and unit tests cannot check the model's language → verify manually in the running application.
- Very short messages may flip between German and English → accepted, the user chose to let the model decide.
- Earlier chats that loaded the weather skill keep that text in their history → no action, they can still be shown and continued.
