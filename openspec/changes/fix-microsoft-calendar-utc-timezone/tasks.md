# Tasks

## 1. Replace the Temporal library

- [ ] 1.1 Replace `@js-temporal/polyfill` with `temporal-polyfill` in `services/web/package.json` and all imports; verify no reference to `@js-temporal` remains and `pnpm lint`, `pnpm build` and `pnpm test` pass

## 2. Read Microsoft times

- [x] 2.1 Add failing tests in `graph.tests.ts` for `toInstant`: `tzone://Microsoft/Utc` with and without `Z`, an explicit offset, an IANA name, `W. Europe Standard Time`, and an unknown name (UTC plus warning); add one for `toPlainDate` with a `Z` suffix; verify they fail for the current code where behaviour changes
- [x] 2.2 Add `windows-iana`, implement the resolution order from design.md in `toInstant`, and take only the date part in `toPlainDate`; verify with `pnpm --filter @homeserver/web vitest run app/startpage/microsoft/_external/graph.tests.ts`
- [x] 2.3 Send `Prefer: outlook.timezone="UTC"` on calendar view requests and event creation; verify with a test that asserts the header on the initial, next-link, delta and create requests

## 3. Skip unreadable items

- [x] 3.1 Add a per-item parsing helper in `graph.ts` that logs and skips failures without logging content; verify with unit tests
- [x] 3.2 Use it for calendars and events in `calendar.ts`, removing the stored version of a failing delta item; verify with a test where one bad event leaves the connection `connected` with the other events
- [x] 3.3 Use it for task lists and tasks in `todo.ts` and for messages in `mail.ts`; verify with one test each that a bad item leaves the others readable

## 4. Show problems in the UI

- [x] 4.1 Record problems in the three workers (skipped items, unknown zones, failed fetch or poll) as in design.md; verify with tests that each appears and is cleared once resolved
- [x] 4.2 Return `problems` with the status and connection status in `status.ts` and `types.ts`; verify with `status` tests and the updated `server.tests.ts`
- [x] 4.3 Add a component that shows the problems from the loaded status on the Microsoft page, without its own polling, and show the reason of a failed connection in the connecting component; verify with story interaction tests for no problem, several problems and a failed connection
- [x] 4.4 Tell the user when disconnecting fails on a connected account (today the error is not rendered) and when a message cannot be loaded; verify with story interaction tests

## 5. Report problems in the greeting

- [x] 5.1 Add the workers' problems to the Microsoft part of the greeting in `initial.ts`, also when the services are not ready in time, without item names; verify with tests in `initial.tests.ts` for no problem, a skipped item and a failed part
- [x] 5.2 Report an error from reading Microsoft data in the greeting instead of failing it; verify with a test that weather and WhatsApp are still summarized
