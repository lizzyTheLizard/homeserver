# Tasks

## 1. Plain text answers

- [x] 1.1 Replace the "Never use Markdown" rule in `services/web/app/assistant/chat/systemPrompt.ts` with the explicit plain text rules from the proposal, including a short plain text example of a multi-item answer; verify with `pnpm --filter @homeserver/web vitest run app/assistant/chat` and `pnpm lint`
- [x] 1.2 Check against the real model in the dev server: in a new chat ask "Get detailed weather" and "What is the weather forecast for Basel?", then repeat the Basel question in a chat that already holds a Markdown answer; verify that no answer contains `**`, `#`, backticks, `|` or list markers other than a simple dash (`- `)
