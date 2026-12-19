# Design

## Context

`openstreetmap.ts` wraps `fetch` in a `cachedFetch` with a module-level cache keyed by URL and sends `User-Agent: gutschi.site`. Its test file currently sends 7 live requests in quick succession (3 reverse, 4 search) with vitest's default 5 s timeout. See proposal.md for the evidence. The live call is intentional and stays.

## Goals / Non-Goals

**Goals:**
- Keep verifying the client against the production Nominatim instance.
- Make a slow or briefly throttled Nominatim not fail the build, while a really broken client (wrong URL, changed response shape, wrong parsing) still does.

**Non-Goals:**
- No stubbing of `fetch`, no change to production code (no retry or timeout in the client).
- No change of the global vitest timeout or retry settings; other tests are not affected.
- No change to the Open-Meteo tests.

## Decisions

- **Fewer requests:** keep three tests, each covering a distinct code path: reverse lookup (Berlin, `getLocationDescription`), search with result (London, `getLocationByName`) and search without result (`rejects.toThrow`). The remaining cases (London/Paris reverse, Tokyo/New York search) exercise the same code with different data and only add load. Alternative: keep all 7 and just raise the timeout; rejected because it keeps violating the 1 req/s policy, which is the likely trigger.
- **Spacing:** a `beforeEach` waits until at least 1.1 s have passed since the previous request of the file (a shared timestamp, no fake timers). Tests in one file run sequentially, and only this file talks to Nominatim, so this is enough to respect the usage policy.
- **Timeout and retry per describe block:** `{ timeout: 30_000, retry: 2 }` passed to the tests of the file (vitest per-test options). Alternative: a global `testTimeout`; rejected to keep other tests fast-failing.
- **Retry of the "no result" test:** it rejects both when Nominatim answers with an empty array and when it is throttled (non-OK status), so it could pass for the wrong reason. The test therefore asserts on the error message of the empty result (the zod "too small" issue) instead of a bare `toThrow()`.

## Risks / Trade-offs

- [Real Nominatim outage still fails the build after 3 attempts] -> Accepted: that is the purpose of the live test, and a re-run resolves it.
- [Worst case run time grows: 3 tests x 3 attempts x 30 s] -> Only reached during an outage; normal run is about 3-5 s.
- [Retries could hide a client that fails intermittently for real] -> Retried tests are reported as such by vitest; the client has no non-deterministic logic.
