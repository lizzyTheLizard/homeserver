# Design

## Context

`toInstant` in `graph.ts` treats only `UTC` and an empty zone as UTC and builds `<dateTime>[<zone>]` for everything else. The failing value already ended in `Z`. Responses are validated and converted as a whole, so one bad item rejects the whole fetch and the worker ends in `error`.

## Goals / Non-Goals

**Goals:** no single value or item from Microsoft breaks a connection, and the user sees what went wrong.

**Non-Goals:** tolerating a broken response envelope (no `value` array) or failed requests; these stay errors. Changes to how times are displayed. Refreshing the lists, including the problems, without a reload. Problem notices anywhere but the Microsoft page and the assistant's greeting. New messages from the assistant when a problem arises during a conversation.

## Decisions

1. **Ask for UTC.** Send `Prefer: outlook.timezone="UTC"` on calendar view requests (including every next and delta link) and on event creation. Microsoft documents the header, but not whether it replaces `tzone://Microsoft/Utc`, so it does not replace decision 2.
2. **Resolution order in `toInstant`:** (a) `dateTime` has `Z` or an offset: use it and ignore the zone; (b) zone empty, `UTC` or `tzone://Microsoft/Utc`: UTC; (c) zone usable by Temporal (IANA); (d) Windows name mapped with `windows-iana`; (e) otherwise UTC with a warning.
   - `windows-iana` over a hand-written table: the mapping is large. Its last release is from 2021, and a newer name falls through to (e).
3. **Validate per item.** The response schema checks only the envelope; each item is parsed and converted on its own, through one shared helper in `graph.ts`. A failing item is logged with its id and the error, never its content. A failing item is not kept in its older version. If a delta update fails for a stored item, the worker does a full fetch instead, because an update may carry only the changed properties.
4. **`temporal-polyfill` 1.x.** Same Temporal API, so mostly import changes, and it uses native Temporal where available (Node 26 has it).
   - Luxon: different API, all date code would be rewritten.
   - Native only: not available in all browsers.
   - The library swap does not fix the bug: native Temporal rejects the zone name too.
   - Tests alias the package to `temporal-polyfill/implementation`, because native Temporal ignores the fake clock. Tests therefore run another Temporal than the server.
5. **Workers hold the current problems.** Each worker keeps a list (area, message, time) next to its status. Skipped items and unknown zones are keyed by item id and cleared when the item is read or removed, or by a new full fetch. A failed fetch or poll is cleared only by a successful one, not when a retry starts. A message names the item by subject, title or name if readable, else by id; only the log omits it.
6. **Problems load with the page.** The status returned by the existing server actions gains `problems`. A new component on the Microsoft page renders them from the loaded status, as the other lists do. When a connection failed, the existing connecting component shows them from the status it already polls; while connecting, none are shown.
   - Own polling for the problems: rejected, they behave like the other lists.
   - Toasts: there is no toast component, and a message that vanishes is easy to miss.
7. **The greeting summarizes, the page details.** `getMicrosoft` adds the workers' problems to its text: area, what happened and how many items, then a reference to the Microsoft page. This also applies when the services are not ready in time. An error thrown while reading Microsoft data is not caught here: the caller reports it, as for any other part of the greeting.
   - No item subjects or titles: they can be written by outsiders (invitations, mail), and the greeting is rendered as Markdown and kept in the model's history.

## Risks / Trade-offs

- [An unknown zone read as UTC shows a shifted time] → warning with the zone name; accepted in favour of a working calendar.
- [A problem arising while the page is open is not visible] → shown on the next load, like new mail.
- [Problems are held in memory] → lost on restart; the first fetch finds them again.
- [Native and polyfilled Temporal differ in edge cases, for example formatting] → existing unit, integration and story tests run after the swap.
