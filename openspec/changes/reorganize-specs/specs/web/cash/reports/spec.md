# Spec Delta

## ADDED Requirements

### Requirement: Negligible report values show as zero
A report SHALL present a value whose magnitude is below 0.005 as zero.

#### Scenario: Negligible values show as zero

- **WHEN** an account's report value is below 0.005 in magnitude
- **THEN** the report shows zero

### Requirement: Reports offer closing or reopening of the period
The reports page SHALL offer to reopen the selected period when the project's latest closing reaches its end, and SHALL otherwise offer to close it, pre-filling the capital and profit accounts from the latest closing. Periods that cannot be closed are refused as described for the closing.

#### Scenario: Closed period offers reopening

- **WHEN** the latest closing date is on or after the period's last day
- **THEN** the reports page offers to reopen the period

#### Scenario: Accounts are pre-filled from the latest closing

- **WHEN** the reports page offers to close the period and a latest closing exists
- **THEN** the capital and profit accounts of the latest closing are pre-selected

#### Scenario: Open period offers closing

- **WHEN** the latest closing date is before the period's last day
- **THEN** the reports page offers to close the period

## MODIFIED Requirements

### Requirement: Reports summarize the project's balances by account type
The reports page SHALL present the project's accounts grouped into the five summaries Incomes, Expenses, Profits, Actives (Cash and Asset) and Passives (Equity and Liability), each listing its member accounts and a total for the group, with each account's value presented according to its type classification.

#### Scenario: Accounts appear in their summary

- **WHEN** the reports page opens for a project
- **THEN** each account is listed under the summary of its type and each summary shows a total

#### Scenario: Report account opens its account journal

- **WHEN** the user selects an account in a report
- **THEN** the account journal of that account opens for the selected period

### Requirement: Archived accounts without a value are hidden
A report SHALL hide an account that is archived and whose report value, rounded as described above, is zero, and SHALL show every other account.

#### Scenario: Empty archived account is hidden

- **WHEN** an archived account has a zero report value
- **THEN** it is not listed in the report

#### Scenario: Archived account with a value is shown

- **WHEN** an archived account has a non-zero report value
- **THEN** it is listed in the report

## REMOVED Requirements

### Requirement: Report values follow the account's classification
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Reports expose the period's close or reopen action
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
