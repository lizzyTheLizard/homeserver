# Proposal

## Why

Opening a chat fails completely when WAHA returns a message without a `timestamp`: validation rejects the whole list (seen in production for 2 messages out of at least 229).

## What Changes

- A message without a time no longer makes loading a chat fail. If it has text, it is shown without a time.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/assistant/whatsapp`: a chat's messages load even if some have no time.

## Impact

`services/web/app/assistant/_external/waha.ts` and its tests. No API, data or dependency changes.
