# web/cash/transactions Specification

## Purpose

Defines the cash journal: how transactions are booked, changed and deleted between two accounts, what a closed period forbids, how opening balances and closing rows appear, and how the general journal, the account journal and its balance chart present them.

## Requirements

### Requirement: Transactions move an amount between two accounts

Every transaction SHALL belong to a cash project of the signed-in user and SHALL record the account credited, the account debited, the amount, the date and a non-empty description; input with a missing or malformed field SHALL be rejected.

#### Scenario: Booking a transaction

- **WHEN** the user saves a transaction with two accounts, an amount, a date and a description
- **THEN** the transaction appears in the project's journal for that date

#### Scenario: Blank description is rejected

- **WHEN** a transaction is saved without a description
- **THEN** the save is rejected

#### Scenario: Malformed input is rejected

- **WHEN** a transaction is saved with a missing or malformed account, amount or date
- **THEN** the save is rejected

#### Scenario: Booking into a foreign project is rejected

- **WHEN** a user creates a transaction for a project they do not own
- **THEN** the save is rejected

### Requirement: Transactions in a closed period cannot be changed

A transaction SHALL NOT be created, changed or deleted when its date lies on or before the project's latest closing date, and a change SHALL also be refused when the transaction's existing date is closed. Transactions dated after the latest closing date remain editable.

#### Scenario: New transaction in a closed period is refused

- **WHEN** a transaction is saved with a date on or before the latest closing date
- **THEN** the save is rejected with a closed-period error

#### Scenario: Deleting from a closed period is refused

- **WHEN** a closed transaction is deleted
- **THEN** the deletion is rejected

#### Scenario: Transaction moved out of a closed period is refused

- **WHEN** an existing closed transaction is saved with a different date
- **THEN** the save is rejected

#### Scenario: Open period accepts a change

- **WHEN** a transaction dated after the latest closing date is created, changed or deleted
- **THEN** the operation proceeds

### Requirement: An existing transaction keeps its project

A transaction SHALL stay in the project it was created in; saving it with a different project SHALL be rejected.

#### Scenario: Changing the project is refused

- **WHEN** a transaction is saved with a project different from the one it was created in
- **THEN** the save is rejected

### Requirement: Saving or deleting a transaction recalculates the affected accounts

Saving or deleting a transaction SHALL rebuild the ledger of every account it credits or debits, and of the accounts it used before a change, from the affected date onwards.

#### Scenario: Saving recalculates both accounts

- **WHEN** a transaction is saved
- **THEN** the credited and debited accounts' running balances from that date are rebuilt

#### Scenario: Deleting recalculates both accounts

- **WHEN** a transaction is deleted
- **THEN** the credited and debited accounts' running balances from that date are rebuilt

### Requirement: The general journal lists the period's transactions

The general journal SHALL list the project's transactions whose date falls inside the selected period, initially sorted by date with the most recent first, showing the credit account, the debit account, the amount, the date and the description.

#### Scenario: Only the period's transactions are listed

- **WHEN** the general journal is opened for a period
- **THEN** transactions inside the period are listed and transactions outside it are not

#### Scenario: Journal is ordered by date descending

- **WHEN** the general journal renders several transactions
- **THEN** they are initially ordered by date with the most recent first

### Requirement: The account journal shows one account's movements with a running total

The account journal SHALL list the selected account's ledger entries inside the period, most recent first, showing the other account, the amount, the total, the date and the description, and SHALL compute the amount and total according to the account's classification.

#### Scenario: Account journal lists the account's entries

- **WHEN** the user selects a single account on the journal page
- **THEN** the account's ledger entries for the period are listed with their running total

#### Scenario: Total column follows the account's classification

- **WHEN** the account is a summation account
- **THEN** the total column shows the accumulated balance, sign-inverted for a credit account

#### Scenario: Period change account shows the change

- **WHEN** the selected account is an Expense, Income or Profit account
- **THEN** the total column shows the change within the period rather than the accumulated balance

### Requirement: An account journal booking records the selected account's side

Booking from the account journal SHALL take the selected account and one other account, SHALL debit the selected account for an amount that increases its balance as displayed and credit it for an amount that decreases it, and SHALL store the amount unsigned.

#### Scenario: An amount that increases the balance debits the account

- **WHEN** the user books an amount that increases the selected account's displayed balance
- **THEN** the selected account is the debit side of the transaction

#### Scenario: An amount that decreases the balance credits the account

- **WHEN** the user books an amount that decreases the selected account's displayed balance
- **THEN** the selected account is the credit side of the transaction

### Requirement: Opening balances are derived from earlier entries

Cash SHALL derive an account's opening balance for a period from the account's most recent ledger entry before that period, and SHALL show it as an Opening Balance row on the account journal of a summation account that has such an entry.

#### Scenario: Opening balance row on a summation account

- **WHEN** a summation account has ledger entries before the selected period
- **THEN** its account journal shows an Opening Balance row carrying that balance

#### Scenario: No earlier entries means no opening row

- **WHEN** the account has no ledger entry before the selected period
- **THEN** no opening-balance row is shown

### Requirement: Derived ledger rows are not editable

The account journal SHALL show the Opening Balance row and the closing rows without offering to edit or delete them; a closing row's description names the closing's month. Rows that describe a real transaction, including the monthly closing's remaining-amount transaction, remain editable.

#### Scenario: Closing row is read-only

- **WHEN** the account journal of a capital or profit account shows a closing entry
- **THEN** the entry describes its month and no edit or delete action is offered

#### Scenario: Opening balance row is read-only

- **WHEN** the account journal shows the Opening Balance row
- **THEN** no edit or delete action is offered

#### Scenario: A remaining-amount transaction is editable

- **WHEN** the account journal shows the monthly closing's remaining-amount transaction
- **THEN** it can be edited and deleted like any other transaction

### Requirement: The account journal shows a balance chart for the selected account

When an account is selected on the account journal page and the period contains ledger entries, the page SHALL show a chart of the account's balance directly above the transaction table, presented like the table's Total column: a line of the running balance for a summation account and bars of the net change per group for an Expense, Income or Profit account. Points SHALL be grouped by day for a single month, by month for a single year and by year for all history.

#### Scenario: Chart shown when an account is selected

- **WHEN** a user opens the journal for a single account that has transactions in the selected period
- **THEN** a chart appears above the transaction table

#### Scenario: Empty period hides the chart

- **WHEN** a user opens the journal for an account whose selected period has no transactions
- **THEN** no chart is shown

#### Scenario: Summation account shows a running-balance line

- **WHEN** the selected account is a summation account with an Opening Balance row
- **THEN** the chart is a line whose first data point is that opening balance

#### Scenario: Expense or income account shows bars of per-group differences

- **WHEN** the selected account is an Expense, Income or Profit account
- **THEN** the chart is a bar chart with one bar per group, each showing only that group's net balance change

#### Scenario: Several transactions in one group collapse

- **WHEN** multiple transactions of the selected period fall within the same day, month or year group
- **THEN** the chart shows a single point for that group (the last transaction's running balance) or a single bar (the group's net change)
