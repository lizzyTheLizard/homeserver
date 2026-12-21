# Proposal

## Why

In the monthly closing the user assigns an account to every imported Neon row by hand. Most rows repeat from month to month (same shop, same subject, same account), so this is tedious work that an LLM can do a first pass on, leaving the user to correct only what is wrong.

## What Changes

- When the Neon step of the monthly closing is opened, account suggestions are requested automatically; no button or other user action is needed.
- The request sends the imported rows, the project's accounts and the assignments from the last few finished monthly closings to the LLM and pre-fills the account (and comment) as soon as the answer arrives, for rows the LLM is reasonably sure about.
- Rows the LLM is not sure about stay unassigned; the LLM must prefer no assignment over a guess.
- Suggestions are only pre-filled in the form. The user reviews and changes them and nothing is booked until the user saves, exactly as today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web/cash/closing`: adds the AI account suggestion for imported Neon rows to the monthly closing workflow.

## Impact

- `services/web/app/cash/[project_id]/[period]/closing/` (server action, Neon component, helper), a new LLM port for cash using the existing Groq/`ai` setup and `AI_API_KEY`.
- Reads past `monthly` rows and their `transaction` rows; no schema change, no migration.
- Sends transaction descriptions, subjects, amounts and account names to the external LLM provider (already the case for the CoEditor, but new for financial data).
