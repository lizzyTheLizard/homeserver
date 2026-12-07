# web/cash Specification

## Purpose

Defines the cash capability's shared model: project-scoped double-entry bookkeeping in which accounts carry a type, a period selects the range being viewed, and every transaction moves an amount between a credit account and a debit account.

## Requirements

### Requirement: Cash books are scoped to a project and a period

Cash SHALL present a user's books as a project and a period, with the journal, accounts, reports and closing pages all addressed by project and period; the accounts page ignores the period. Opening cash without an explicit project SHALL continue to the user's only project at the current period, or to the project list when there is none or several, and an unspecified period SHALL mean the current period. A project the user does not own SHALL be reported as not found.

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

### Requirement: Account types determine how balances are presented

Every account SHALL have one of the types Cash, Asset, Equity, Liability, Income, Expense or Profit. Equity, Liability and Income SHALL be treated as credit accounts whose displayed balance is sign-inverted. Cash, Asset, Equity and Liability SHALL be treated as summation accounts showing a running balance, while Expense, Income and Profit SHALL show only the change within the selected period.

#### Scenario: Credit account balance is sign-inverted
- **WHEN** an account of a credit type is displayed in a journal, report or chart
- **THEN** its balance is shown with the sign inverted relative to the stored ledger

#### Scenario: Summation account shows a running balance
- **WHEN** an account of a summation type is displayed for a period
- **THEN** it shows the balance carried into and running through the period

#### Scenario: Expense or income account shows the period change
- **WHEN** an account of type Expense, Income or Profit is displayed for a period
- **THEN** it shows only the change within that period, not the accumulated balance

#### Scenario: An account may be both credit and summation
- **WHEN** an account of type Equity is displayed
- **THEN** its running balance is shown sign-inverted, because Equity is both a credit and a summation type

### Requirement: Periods select the range being viewed

Cash SHALL accept a period of all history, the current period, a year, a month or a day, and SHALL treat a period written with a trailing plus as open-ended so that it runs to the end of the books. The current period SHALL be the previous calendar month, and all history SHALL span from the first to the last representable date.

#### Scenario: Open-ended period runs on
- **WHEN** the period is written with a trailing plus
- **THEN** the period has no end and includes everything from its start onwards

#### Scenario: Current period is the previous month
- **WHEN** the period is the current period
- **THEN** it covers the calendar month before the present one

#### Scenario: All history is unbounded
- **WHEN** the period is all history
- **THEN** it starts at the earliest representable date and ends at the latest

#### Scenario: Invalid period is rejected
- **WHEN** the period segment is not numeric or names no supported period
- **THEN** the page fails with an error instead of showing data

#### Scenario: An impossible date is adjusted
- **WHEN** the period names a day or month that does not exist, such as 2026-02-31
- **THEN** it is clamped to the nearest valid date rather than rejected

### Requirement: Cash requires owning at least one project

Access to the cash application SHALL be granted only to a user who owns at least one cash project, and every cash query and mutation SHALL be limited to the signed-in user's own data.

#### Scenario: A user without projects has no cash access
- **WHEN** a user who owns no cash project opens a cash page or action
- **THEN** the request is rejected

#### Scenario: A user only sees their own data
- **WHEN** a user views or changes cash data
- **THEN** only records owned by that user are read or written

### Requirement: Cash mutations are recorded in the event log

Creating, changing or deleting cash records SHALL append an informational entry to the application's event log naming the affected record.

#### Scenario: A transaction mutation is logged
- **WHEN** a transaction is created, changed or deleted
- **THEN** an informational event naming the transaction is recorded

#### Scenario: An account or closing mutation is logged
- **WHEN** an account, a closing or a monthly closing is changed
- **THEN** an informational event describing the change is recorded
