## ADDED Requirements

### Requirement: Transaction input is checked on save

Transaction input SHALL be validated as identifiers for the project and both accounts, a numeric amount, a date and a non-empty description, and creating a transaction SHALL require the project to belong to the signed-in user.

#### Scenario: Malformed input is rejected
- **WHEN** a transaction is saved with a missing or malformed field
- **THEN** the save is rejected

#### Scenario: Booking into a foreign project is rejected
- **WHEN** a user creates a transaction for a project they do not own
- **THEN** the save is rejected

## MODIFIED Requirements

### Requirement: Transactions move an amount between two accounts

Every transaction SHALL belong to one cash project and SHALL record the account credited, the account debited, the amount, the date and a non-empty description.

#### Scenario: Booking a transaction
- **WHEN** the user saves a transaction with two accounts, an amount, a date and a description
- **THEN** the transaction appears in the project's journal for that date

#### Scenario: Blank description is rejected
- **WHEN** a transaction is saved without a description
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

## REMOVED Requirements

### Requirement: Transaction input is validated
**Reason**: Replaced by "Transaction input is checked on save"; the date is not checked for being a real calendar day or for its format before saving.
**Migration**: See "Transaction input is checked on save".

### Requirement: Responsive chart layout
**Reason**: Page-width fitting of the chart is visual layout, not a behaviour contract.
**Migration**: None.
