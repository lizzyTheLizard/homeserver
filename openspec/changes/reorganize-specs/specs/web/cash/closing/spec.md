## ADDED Requirements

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

### Requirement: The monthly workflow imports Neon transactions from a CSV

The monthly closing SHALL accept a semicolon-separated CSV export with a header row of Date and Amount, plus optional Description and Subject, dated `YYYY-MM-DD` with amounts having at most two decimals, store its rows, and once the user has assigned accounts create the transactions of the assigned rows and one transaction for the total of the unassigned rows.

#### Scenario: Confirmed rows become transactions
- **WHEN** the user imports the Neon export and assigns accounts to its rows
- **THEN** one transaction per assigned row is created between the Neon account and the assigned account

#### Scenario: Unassigned rows become a remaining transaction
- **WHEN** some imported rows are not assigned to an account
- **THEN** a transaction for their total is booked between the Neon account and the remaining account, dated the period's last day

#### Scenario: Fully assigned rows still write a zero remaining transaction
- **WHEN** every imported row is assigned to an account
- **THEN** a remaining-amount transaction of zero is still written for the period's last day

#### Scenario: Malformed CSV is rejected
- **WHEN** the imported file is missing the Date or Amount column, or a value does not match the expected format, or the file is empty
- **THEN** the import is rejected

#### Scenario: Neon dates must lie inside the period
- **WHEN** an imported Neon date lies outside the addressed month
- **THEN** the initialization is rejected

### Requirement: Shared transactions are categorised before the monthly closing finishes

The monthly closing SHALL let the user assign a category to each shared-account entry of the period before finishing, suggesting the categories Vormonat, Ferien, Steuern and Alltag, SHALL require a category on every row before saving, and SHALL treat amounts categorised as Vormonat as a repayment of the shared account's prior balance.

#### Scenario: Categories are stored with the closing
- **WHEN** the user finishes the monthly closing with categories assigned
- **THEN** the shared categories are stored on the monthly closing

#### Scenario: An uncategorised row blocks saving
- **WHEN** a shared-account entry of the period has no category
- **THEN** the categories cannot be saved

#### Scenario: Mismatched previous amount is reported
- **WHEN** the shared account's carried balance plus the Vormonat amount is not below one cent
- **THEN** the finished view reports that the previous amount does not match the repaid amount

## REMOVED Requirements

### Requirement: Closing a period writes one closing per month
**Reason**: Replaced by "Closing a period writes a closing for each month"; the claim that nothing is written for an empty range does not match the code, which closes at least the first month, and the report page only offers closing for an open period.
**Migration**: See "Closing a period writes a closing for each month".

### Requirement: A closing locks the transactions up to its date
**Reason**: Duplicate of the requirement that transactions in a closed period cannot be changed.
**Migration**: See "Transactions in a closed period cannot be changed" in web/cash/transactions.
