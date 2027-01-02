# Proposal

## Why

The assistant's weather skill is no longer wanted. The system prompt also says nothing about the answer language, so the language of an answer is left to chance, especially since the prompt and the skills are written in English.

## What Changes

- Remove the system skill `weather` from the assistant application. Its name becomes free for user skills.
- The weather tools stay: the chat can still look up the weather, now without the skill's fixed answer format.
- The system prompt tells the assistant to recognize the language of the user's message and to answer in it. If the language is unclear, it answers in German or English, whichever it judges more likely.

Not affected: the start page assistant and its own weather skill.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/assistant/chat`: adds a requirement for the language of answers.

## Impact

- `services/web/app/assistant/_skills/weather.md` is deleted.
- `services/web/app/assistant/chat/systemPrompt.ts` gets the language rule.
- Tests that expect the `weather` system skill: `_data/SystemSkill.tests.ts`, `_tools/skill-tools.tests.ts`, `skills/server.tests.ts`, `chat/api/route.tests.ts`.
- No database, API or dependency changes.
