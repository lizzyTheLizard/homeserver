# Spec Delta

## ADDED Requirements

### Requirement: The accounts page lists, edits and deletes accounts
The accounts page SHALL list the project's accounts ordered by name, including archived ones, and SHALL let the user edit an account's name, type and archived flag or delete the account.

#### Scenario: Accounts are listed alphabetically

- **WHEN** the accounts page opens
- **THEN** the project's accounts are listed in name order, archived accounts included

#### Scenario: Editing an account of the user's project succeeds

- **WHEN** the user saves changes to an account of one of their projects
- **THEN** the account is updated

#### Scenario: Editing another user's account fails

- **WHEN** a save targets an account that does not belong to the user or not to the addressed project
- **THEN** the save fails

### Requirement: Deleting an account deletes the entries that reference it
Deleting an account SHALL also remove the transactions, closings, ledger entries and monthly closings that reference it.

#### Scenario: Account deletion removes its transactions

- **WHEN** an account that is used by transactions is deleted
- **THEN** those transactions are gone

#### Scenario: Account deletion removes its monthly closings

- **WHEN** an account that a monthly closing references is deleted
- **THEN** those monthly closings are gone

### Requirement: Archived accounts are not offered for booking
An archived account SHALL remain listed on the accounts page, and SHALL NOT be offered among the account choices when booking a transaction, importing a monthly closing and choosing the capital and profit accounts of a closing.

#### Scenario: Archived account is listed

- **WHEN** the accounts page renders the project's accounts
- **THEN** archived accounts are shown

#### Scenario: Archived account is not offered

- **WHEN** the user books a transaction, sets up a monthly closing or closes a period
- **THEN** archived accounts are not offered as choices

## MODIFIED Requirements

### Requirement: Accounts belong to a project and have a type
Every account SHALL belong to exactly one cash project and SHALL have a non-empty name, a type from the supported list and an archived flag.

#### Scenario: Created account carries its type

- **WHEN** a user creates an account with a name and a type
- **THEN** the account appears in the project's accounts with that name and type

#### Scenario: Blank name is rejected

- **WHEN** a user saves an account with an empty name
- **THEN** the save is rejected

#### Scenario: Unknown type is rejected

- **WHEN** a user saves an account with a type outside the supported list
- **THEN** the save is rejected

## REMOVED Requirements

### Requirement: Accounts are listed by name and can be edited and deleted
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Deleting an account removes its ledger entries
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Archived accounts remain visible but cannot be booked
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Opening balances are derived from earlier entries
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
