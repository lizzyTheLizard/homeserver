# Proposal

## Why

Microsoft marked an event time with the zone name `tzone://Microsoft/Utc`, which the web application cannot read, so the whole calendar fetch failed. It is the second time that a single unexpected value from Microsoft broke a whole connection (the first was a calendar without an owner).

## What Changes

- Times from Microsoft are read whatever zone they name: UTC markers, Windows zone names and IANA names are understood, and an unknown name is treated as UTC and logged.
- Calendar requests ask Microsoft to answer in UTC.
- A calendar, event, task list, task or mail message that cannot be read is skipped and logged instead of failing the whole fetch.
- The Microsoft page tells the user about problems: skipped items, times read as UTC because of an unknown zone, the reason of a failed connection, and failed actions. The problem list is loaded and updated like the other lists on the page.
- The assistant's greeting reports the same problems. A failure while reading Microsoft data is reported there instead of failing the whole greeting.
- `@js-temporal/polyfill` (0.5.1) is replaced by `temporal-polyfill` (1.x) in the web application.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/startpage/microsoft`: unexpected time zones and unreadable items no longer break the connection, and problems are shown to the user.
- `web/startpage/assistant`: the greeting reports problems with Microsoft data.

## Impact

- `services/web/app/startpage/microsoft/_external/` (`graph.ts`, `calendar.ts`, `todo.ts`, `mail.ts` and tests).
- Dependencies of `services/web`: adds `temporal-polyfill` and `windows-iana`, removes `@js-temporal/polyfill`.
- Every file that imports Temporal (about 34, including other areas such as cash).
- The Microsoft status returned to the page gains a list of problems; a new notice component on the Microsoft page.
- The assistant's greeting (`services/web/app/startpage/assistant/chat/initial.ts`).
- No database changes.
