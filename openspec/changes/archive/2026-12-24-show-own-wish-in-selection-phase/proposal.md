# Proposal

## Why

Once a group moves to the selection phase, the group page no longer shows the participant's own wish: it only offers wishes to choose and, after the choice, the chosen wish. Participants lose sight of what they posted and cannot check it any more.

## What Changes

- The group page shows the participant's own wish (title and description, read-only) during the selection phase, both while they still have to choose a wish and after they have chosen one.
- The own wish is shown only to its author; it is still never shown next to the selectable wishes of others and never reveals who chose it.

## Capabilities

### New Capabilities

### Modified Capabilities

- `wichteln`: a new requirement that participants keep seeing their own wish in the selection phase.

## Impact

- `services/wichteln/app/gruppen/[groupId]/page.tsx` (selection phase rendering) and, if needed, `app/globals.css`.
- `openspec/specs/wichteln/spec.md` via the delta spec. No database, API or dependency changes.
