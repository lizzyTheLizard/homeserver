# web/cash/closing Specification

## Purpose

Defines cash closing: the closings that lock a period, how profit is carried to the capital account, how a period is reopened, and the monthly closing workflow driven from the closing page.

## Requirements

### Requirement: Closing, reopening and the monthly closing workflow are limited to single periods

Closing or reopening a period SHALL be possible only for a single month or a single year, and the monthly closing workflow SHALL accept only a single month.

#### Scenario: The monthly closing workflow rejects a non-monthly period

- **WHEN** the addressed period of the monthly closing is not a single month
- **THEN** the monthly closing reports that the period is not a valid monthly period

#### Scenario: A period that cannot be closed fails

- **WHEN** the user closes or reopens all history, an open-ended period or a single day
- **THEN** the action fails with an error and nothing is changed

### Requirement: The capital and profit accounts receive the closing

A closing SHALL be booked against the chosen capital and profit accounts; when the same account is chosen for both, the closing's ledger row SHALL carry the amount zero.

#### Scenario: Both roles on one account

- **WHEN** a closing is written with the same account as capital and as profit account
- **THEN** the ledger row for that account carries the amount zero instead of a doubled amount

### Requirement: Reopening a period removes its closings

Reopening a period SHALL remove every closing dated on or after the last day of the period's first month and SHALL rebuild the ledger of the capital and profit accounts from that date.

#### Scenario: Reopening removes the affected closings

- **WHEN** a period is reopened
- **THEN** the closings from the period's first month onwards are gone and the capital and profit accounts are recalculated

#### Scenario: Reopening an open period changes nothing

- **WHEN** a period with no closings is reopened
- **THEN** nothing is changed

### Requirement: The monthly closing workflow moves through its states in order

The monthly closing workflow SHALL pass through the states Neon, Neon check, Credit card check, Shared check, Shared and Finished in that order: assigning accounts to the imported Neon rows moves it on from Neon, confirming moves each check state on and saving the shared categories finishes it. A transition from a state that does not permit it SHALL be rejected.

#### Scenario: Workflow advances state by state

- **WHEN** the user confirms a check step
- **THEN** the monthly closing workflow moves to the next state

#### Scenario: Invalid transition is rejected

- **WHEN** a check is confirmed from a state that is not a check state
- **THEN** the request is rejected

#### Scenario: An already closed period is reported

- **WHEN** the period already has a closing that reaches its last day and the monthly closing is not finished
- **THEN** the monthly closing reports that the period is already closed

### Requirement: The monthly closing imports Neon transactions from a CSV file

The monthly closing SHALL accept a semicolon-separated CSV export with a header row of Date and Amount, plus optional Description and Subject, dated `YYYY-MM-DD` with amounts having at most two decimals, store its rows, and once the user has assigned accounts create the transactions of the assigned rows and one transaction for the total of the unassigned rows.

#### Scenario: Confirmed rows become transactions

- **WHEN** the user imports the Neon export and assigns accounts to its rows
- **THEN** one transaction per assigned row is created between the Neon account (chosen when the monthly closing is set up) and the assigned account

#### Scenario: Unassigned rows become a remaining transaction

- **WHEN** some imported rows are not assigned to an account
- **THEN** a transaction for their total is booked between the Neon account and the remaining account (also chosen when the monthly closing is set up), dated the period's last day

#### Scenario: Malformed CSV is rejected

- **WHEN** the imported file is missing the Date or Amount column, or a value does not match the expected format, or the file is empty
- **THEN** the import is rejected

#### Scenario: Neon dates must lie inside the period

- **WHEN** an imported Neon date lies outside the addressed month
- **THEN** the import is rejected

### Requirement: Shared transactions are categorised before the monthly closing finishes

The monthly closing SHALL let the user assign a category to each shared-account entry of the period before finishing, suggesting the categories "Vormonat", "Ferien", "Steuern" and "Alltag" (other values are allowed), SHALL require a category on every row before saving, and SHALL treat amounts categorised as "Vormonat" as a repayment of the shared account's prior balance.

#### Scenario: Categories are stored with the closing

- **WHEN** the user finishes the monthly closing with categories assigned
- **THEN** the shared categories are stored on the monthly closing

#### Scenario: An uncategorised row blocks saving

- **WHEN** a shared-account entry of the period has no category
- **THEN** the categories cannot be saved

#### Scenario: Mismatched previous amount is reported

- **WHEN** the shared account's carried balance plus the "Vormonat" amount is not below one cent
- **THEN** the finished view reports that the previous amount does not match the repaid amount

### Requirement: Closing a period writes a closing for each month

Closing a period SHALL write one closing per month, from the month after the project's latest closing, or the month of the oldest transaction, or the period's first month when neither exists, through the period's last month. Each closing SHALL be dated the last day of its month and SHALL carry the month's profit, computed as income minus expense, against the chosen capital and profit accounts.

#### Scenario: Closing a year writes twelve closings

- **WHEN** a year period is closed and no earlier closing exists
- **THEN** one closing per month of that year is written, each dated the last day of its month

#### Scenario: Profit is income minus expense

- **WHEN** a closing is written for a month
- **THEN** its profit equals that month's income minus that month's expense

#### Scenario: Closing continues after the latest closing

- **WHEN** a later period is closed after an earlier closing exists
- **THEN** the closings start with the month after the latest closing

### Requirement: The monthly closing suggests accounts for imported Neon rows

When the Neon step is shown, the monthly closing SHALL automatically request account suggestions without any user action, while the user can already work on the rows. The suggestion SHALL use the accounts of the project and the assignments made in the project's most recent finished monthly closings, SHALL cover only rows that have no account yet, and SHALL only be pre-filled in the form for the user to review.

#### Scenario: Suggestions are pre-filled

- **WHEN** the Neon step is opened and earlier closings assigned rows with the same description or subject to an account
- **THEN** the matching unassigned rows get that account and a comment pre-filled and nothing is booked until the user saves

#### Scenario: Suggestions can be changed

- **WHEN** the user changes or clears a suggested account before saving
- **THEN** the transactions are created from the user's final choice

#### Scenario: Manual assignments are kept

- **WHEN** the user has already chosen an account for a row before the suggestions arrive
- **THEN** that row is left unchanged

### Requirement: Suggestions are made only when reasonably certain

A row SHALL receive a suggested account only when it clearly matches the earlier assignments or the account's purpose; otherwise it SHALL stay unassigned. A suggestion naming an account that does not belong to the project SHALL be ignored.

#### Scenario: Uncertain row stays unassigned

- **WHEN** a row has no clear match in the earlier assignments
- **THEN** the row stays without an account

#### Scenario: Unknown account is ignored

- **WHEN** the suggestion refers to an account that is not part of the project
- **THEN** the row stays without an account

### Requirement: Suggestion failures do not block the closing

When no suggestion can be obtained, the monthly closing SHALL report an error and the user SHALL still be able to assign accounts manually and save.

#### Scenario: LLM unavailable

- **WHEN** the LLM request fails or returns an unusable answer
- **THEN** an error is shown, no row is changed and manual assignment and saving still work

#### Scenario: No earlier closings

- **WHEN** the project has no finished monthly closing yet
- **THEN** suggestions are still requested from the accounts alone and uncertain rows stay unassigned
