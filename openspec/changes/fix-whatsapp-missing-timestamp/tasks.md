# Tasks

## 1. Accept messages without a timestamp

- [ ] 1.1 Make `timestamp` in `messageSchema` (`app/assistant/_external/waha.ts`) optional (`nullish`, as in `chatSchema`) and add a `mapMessages` test in `waha.tests.ts` for a text message without one; verify `pnpm --filter @homeserver/web vitest run app/assistant/_external/waha.tests.ts` passes
