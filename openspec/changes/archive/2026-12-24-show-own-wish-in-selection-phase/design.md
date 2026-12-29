# Design

## Context

`GroupPage` renders `WishPhase` or `SelectionPhase`. `SelectionPhase` returns either the chosen wish or the picker and never uses `user.wish`. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Show `user.wish` read-only in the selection phase in both sub-states.

**Non-Goals:**
- Editing the wish after selection starts, showing who chose it, or any data/store change.

## Decisions

- Add a small internal `OwnWish` section in `page.tsx`, rendered by `GroupPage` below `SelectionPhase`, reusing the existing `.wish` / `.card` styles. Alternative: put it in `SelectionPhase` twice; rejected as duplication.
- Place it after the chosen wish / picker so the primary action stays first.
- Show nothing if `user.wish` is null (cannot occur after selection starts, as it requires all wishes).

## Risks / Trade-offs

- [Own wish visually confused with the chosen one] → distinct heading ("Dein eingetragener Wunsch") and no `chosen` highlight class.
