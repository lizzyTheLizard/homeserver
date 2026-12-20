# Design

## Context

The Neon step (`MonthlyNeon.tsx`) keeps the account and comment per row in client state and calls `addNeonTransactions` on save, which creates the transactions. A finished monthly stores its `neon_transactions` with the `transaction_id` of the booking created for each assigned row, and the `transaction` table holds the other account and the description. So the history of past assignments already exists; no new data is needed. LLM access exists in `coeditor/_external/AiPort.ts` (Vercel `ai` with the Groq provider and `AI_API_KEY`). See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:**
- One server action returns suggestions (`order`, `accountId`, `comment`) for the rows; the client requests it automatically when the Neon step is shown and merges the answer into the form state.
- Conservative: wrong suggestions cost the user more than missing ones.

**Non-Goals:**
- No automatic saving (suggestions are never booked without Save), no learning or stored rules, no suggestions for the credit card or shared steps, no changes to the CSV import.

## Decisions

- **History source:** join the last 6 finished monthlies of the project (before the current period) with their transactions and keep per assigned row: date, description, subject, amount and the counter account (credit or debit account that is not the Neon account) plus the booking description. Cap the history (most recent 300 rows) to keep the prompt small. Alternative: all transactions of the project; rejected as noisy and costly.
- **Prompt content:** system prompt states the task and the rule "assign only if reasonably sure, otherwise `null`"; user message is JSON with `accounts` (id, name, type), `history` and `rows` (order, date, amount, description, subject). Account names (not only ids) are sent so the model can use the account purpose when history is missing.
- **Structured output:** `generateText` with a Zod-validated JSON schema `{ suggestions: [{ order, accountId | null, confidence: 'high' | 'low' }] }`, temperature 0. Only `high` entries with an id that exists in the project are applied; everything else is dropped on the server. The comment is the booking description of the most similar historical row if the model returns one, otherwise the existing default (subject or description) is used by the client.
- **Placement:** a new `closing/__helper/SuggestNeonAccounts.ts` (prompt building, parsing, filtering; unit-testable without the LLM) and a port `app/cash/_external/AiPort.ts` that wraps the model call, mirroring the CoEditor port (same model, `AI_API_KEY`, logging). The server action `suggestNeonAccounts(projectId, period)` lives in `closing/server.ts`, reads the rows from the stored monthly, and returns an `ActionResponse`.
- **Trigger:** automatic, from a `useEffect` in `MonthlyNeon.tsx` on mount, guarded by a ref so React strict mode and re-renders send only one request. It does not block the page (no server-side work in `loadData`), the table is usable immediately and a small "Suggesting accounts…" indicator shows while waiting. Alternative: compute during CSV import and store the result; rejected as it needs persistence and delays the import.
- **Merge:** when the answer arrives only rows that still have no account are filled, so edits made in the meantime win. Reloading the page requests again, which is cheap since nothing is stored.
- **Privacy:** only data of the authenticated user's project is read (owner-scoped queries); the external call is the same provider as the CoEditor.

## Risks / Trade-offs

- [Wrong assignment is overlooked] → Only high-confidence suggestions are applied, they are visibly pre-filled in the editable form, and nothing is saved without the user's Save.
- [Prompt injection via transaction descriptions] → The output is restricted to ids of known accounts and cannot trigger any action; the user reviews it.
- [Financial data goes to an external provider] → Same provider as the CoEditor, only the minimal fields are sent and no names of persons beyond what the bank text contains.
- [LLM cost/latency for large imports] → Capped history, a single request per opening of the step, non-blocking UI.
- [Each page reload costs one LLM call] → Accepted; the step is opened rarely (once a month).
