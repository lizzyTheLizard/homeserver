# Spec Delta

## ADDED Requirements

### Requirement: Account types classify how balances are presented
Every account SHALL have one of the types Cash, Asset, Equity, Liability, Income, Expense or Profit. Equity, Liability and Income SHALL be treated as credit accounts whose displayed balance is sign-inverted. Cash, Asset, Equity and Liability SHALL be summation accounts showing a running balance, while Expense, Income and Profit SHALL show only the change within the selected period. Income is therefore both a credit account and a period-change account.

#### Scenario: Credit account balance is sign-inverted

- **WHEN** an account of a credit type is displayed in a journal, report or chart
- **THEN** its balance is shown with the sign inverted relative to the stored ledger

#### Scenario: Summation account shows a running balance

- **WHEN** an account of a summation type is displayed for a period
- **THEN** it shows the balance carried into and running through the period

#### Scenario: Expense or income account shows the period change

- **WHEN** an account of type Expense, Income or Profit is displayed for a period
- **THEN** it shows only the change within that period, not the accumulated balance

## MODIFIED Requirements

### Requirement: Cash books are scoped to a project and a period
Cash SHALL present a user's books as a project and a period: the journal, reports and closing pages are addressed by project and period, the accounts page by project only. Opening cash without a project SHALL open the journal of the user's only project for the current period, or the project list when there is none or several. Every cash query and mutation SHALL be limited to the signed-in user's own data, so a project of another user is reported as not found.

#### Scenario: Opening cash with a single project

- **WHEN** the user owns exactly one cash project and opens the cash application
- **THEN** cash opens that project's journal for the current period

#### Scenario: Opening cash without a single project

- **WHEN** the user owns no project or several projects and opens the cash application
- **THEN** cash shows the user's project list

#### Scenario: The accounts page is addressed by project only

- **WHEN** the user opens the accounts page
- **THEN** the page shows that project's chart of accounts; the period in the address does not change it

#### Scenario: A period page is addressed by project and period

- **WHEN** the user opens the journal, reports or closing page
- **THEN** the page shows that project for the selected period

#### Scenario: A foreign or unknown project is not found

- **WHEN** the user opens a page of a project that does not exist or belongs to someone else
- **THEN** a project-not-found page is shown

### Requirement: Periods select the range being viewed
Cash SHALL accept a period of all history, the current period, a year, a month or a day, and SHALL treat a period written with a trailing plus as open-ended so that it runs to the end of the books. The current period SHALL be the previous calendar month, and all history SHALL have no start and no end.

#### Scenario: Open-ended period runs on

- **WHEN** the period is written with a trailing plus
- **THEN** the period has no end and includes everything from its start onwards

#### Scenario: Current period is the previous month

- **WHEN** the period is the current period
- **THEN** it covers the calendar month before the present one

#### Scenario: All history is unbounded

- **WHEN** the period is all history
- **THEN** it has no start and no end

#### Scenario: Invalid period is rejected

- **WHEN** the period segment is not numeric or names no supported period
- **THEN** the page fails with an error instead of showing data

#### Scenario: An impossible date is adjusted

- **WHEN** the period names a day or month that does not exist, such as 2026-02-31
- **THEN** it is clamped to the nearest valid date rather than rejected

## REMOVED Requirements

### Requirement: Account types determine how balances are presented
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Cash requires owning at least one project
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Cash mutations are recorded in the event log
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
