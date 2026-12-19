# Proposal

## Why

The web unit tests in `openstreetmap.tests.ts` call the live Nominatim (OpenStreetMap) API on purpose, to prove that the client works against the production instance. They fail intermittently in the "Pull request" pipeline: in the failed runs that reached the web tests (`49881116160`, `49546412244`, `49315378634`) the failure was always `TestTimeoutError: Test timed out in 5000ms`, on a different test each time (Berlin, New York, non-existent place). The file fires 7 requests back to back, while Nominatim's usage policy allows at most 1 request per second, and the pipeline runs on shared GitHub runner IPs, so requests get throttled or are slow and exceed vitest's 5 s default timeout. Flaky tests block unrelated dependency PRs (Renovate) and train people to re-run red builds.

## What Changes

- Keep the tests against the live Nominatim instance, but make them behave like a polite, tolerant client: fewer requests (one reverse lookup, one search, one search without a result; the redundant London/Paris/Tokyo/New York variants go), at least 1 s between requests, an explicit timeout of 30 s per test and up to 2 retries of a failed test.
- No stubs, no production code change, no change to observable behaviour.
- The Open-Meteo test is out of scope: it never failed in the analysed runs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a test-only change; `skip_specs: true` is set in `.openspec.yaml`.

## Impact

- `services/web/app/startpage/assistant/_external/openstreetmap.tests.ts` (rewritten)
- No production code, dependency, pipeline or spec change.
