# Tasks

## 1. Stop the stall timer when an answer ends

- [x] 1.1 Add tests with fake timers to `AiChatConnection.tests.ts` for a completed answer, an error event and an interrupted stream, each asserting the state is still `ready` well after the stall timeout; verify they fail before the fix
- [x] 1.2 In `AiChatConnection.ts`, restart the stall timer only while the answer is still running and clear it when an error is handled; verify the tests of 1.1 and the existing ones pass
- [x] 1.3 Add a test that a running answer without events is still reported as stalled; verify it passes

## 2. Checks

- [ ] 2.1 Run `pnpm lint` and the web unit tests; verify both pass
