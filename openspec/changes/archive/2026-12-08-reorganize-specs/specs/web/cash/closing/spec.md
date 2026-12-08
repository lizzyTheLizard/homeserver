# Spec Delta

## ADDED Requirements

### Requirement: Closing, reopening and the monthly closing workflow are limited to single periods
Closing or reopening a period SHALL be possible only for a single month or a single year, and the monthly closing workflow SHALL accept only a single month.

#### Scenario: The monthly closing workflow rejects a non-monthly period

- **WHEN** the addressed period of the monthly closing is not a single month
- **THEN** the monthly closing reports that the period is not a valid monthly period

#### Scenario: A period that cannot be closed fails

- **WHEN** the user closes or reopens all history, an open-ended period or a single day
- **THEN** the action fails with an error and nothing is changed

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Closing a period writes one closing per month
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: A closing locks the transactions up to its date
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Closing entries appear in the account journal as derived rows
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The monthly closing workflow steps through its states
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The monthly workflow imports Neon transactions from a CSV
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Finishing the monthly workflow does not itself write a closing
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
