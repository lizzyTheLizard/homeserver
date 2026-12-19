# Tasks

## 1. OpenStreetMap live tests

- [x] 1.1 Reduce `services/web/app/startpage/assistant/_external/openstreetmap.tests.ts` to three live tests (reverse lookup Berlin, search London, search without result) and verify the file still passes with `pnpm --filter @homeserver/web vitest run app/startpage/assistant/_external/openstreetmap.tests.ts --project unit`.
- [x] 1.2 Add a `beforeEach` that enforces at least 1.1 s between two requests of the file, and give the tests a timeout of 30 s and `retry: 2`; verify by running the file and checking in the output that consecutive tests are at least 1.1 s apart.
- [x] 1.3 Make the "no result" test assert on the empty-result error instead of a bare `toThrow()`; verify the test fails when `getLocationByName` is temporarily made to throw a different error (then revert).

## 2. Verification

- [x] 2.1 Run the file 10 times in a row (`for i in $(seq 10); do pnpm --filter @homeserver/web vitest run app/startpage/assistant/_external/openstreetmap.tests.ts --project unit || break; done`) and verify all runs are green.
- [x] 2.2 Run `pnpm lint` and `pnpm --filter @homeserver/web test` and verify both pass.
