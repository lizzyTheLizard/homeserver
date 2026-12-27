# Proposal

## Why

About 15 seconds after an answer has ended, the assistant chat switches to "Connection slow — waiting for response" although no request is running. The input stays disabled and nothing can end that state, so the user has to restart the conversation.

The cause is in the chat client (`services/web/app/startpage/_components/AiChatConnection.ts`): every stream event restarts the stall timer, including the one that ends the answer, and an interrupted answer never stops it. The periodic `/shared/ping` request does not touch the chat state; it only appeared to be the trigger.

## What Changes

- The stall detection stops when an answer ends: completed, reported as failed, or interrupted.
- Unit tests cover all three endings.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/startpage`: state that a chat with no answer in progress is never shown as slow.

## Impact

- `AiChatConnection.ts` and `AiChatConnection.tests.ts`. No server, API or dependency changes.
