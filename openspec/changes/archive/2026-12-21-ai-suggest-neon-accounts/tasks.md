# Tasks

## 1. History and suggestion logic

- [x] 1.1 Add a data function that loads the assignments of the last finished monthly closings (counter account and description per Neon row) and cover it with an integration test in `server.tests.ts` using PGlite
- [x] 1.2 Add `__helper/SuggestNeonAccounts.ts` building the prompt input and parsing and filtering the model answer (unknown accounts, low confidence, already assigned rows dropped); verify with unit tests

## 2. LLM port and server action

- [x] 2.1 Add `app/cash/_external/AiPort.ts` calling the model with a Zod-validated JSON output and verify it with a unit test using a mocked model
- [x] 2.2 Add the `suggestNeonAccounts` server action to `closing/server.ts` (NEON state only, owner-scoped) and verify success, wrong state and LLM failure in `server.tests.ts`

## 3. UI

- [x] 3.1 Make `MonthlyNeon.tsx` request suggestions automatically once on mount, merge them into rows that still have no account, keep manual assignments, show a loading indicator and errors; verify the merge rules with a unit test of the extracted helper and that the request is sent once via a ref guard
- [x] 3.2 Update `app/cash/CASH.md` and the `web/cash/closing` spec text if needed, and verify `pnpm lint` and `pnpm test` pass for `@homeserver/web`

## Workflow follow-up

- Archive the change after review.
