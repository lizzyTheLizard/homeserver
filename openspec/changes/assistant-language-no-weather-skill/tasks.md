# Tasks

## 1. Remove the weather skill

- [x] 1.1 Delete `services/web/app/assistant/_skills/weather.md`
- [x] 1.2 Update `_data/SystemSkill.tests.ts` to expect `calendar`, `email`, `todo` and `whatsapp`
- [x] 1.3 Move `_tools/skill-tools.tests.ts`, `skills/server.tests.ts` and `chat/api/route.tests.ts` to another system skill where they use `weather` as one

## 2. Answer language

- [x] 2.1 Add the language rule to `services/web/app/assistant/chat/systemPrompt.ts`: recognize the language of the latest user message and answer in it, German or English if unclear, translate English wording from skills, examples and tool results; text written for others keeps the language of that conversation
- [x] 2.2 Mark the formatting example in the prompt as showing the layout only

## 3. Verify

- [x] 3.1 Run `pnpm lint` and `pnpm test` and fix failures
- [x] 3.2 Try the chat with a German, a French and an unclear message (needs the running application and model access)
