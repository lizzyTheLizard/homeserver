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

### Requirement: Archived accounts remain visible but cannot be booked

An archived account SHALL remain listed on the accounts page, and SHALL be excluded from the account choices offered when booking a transaction, importing a monthly closing and choosing the capital and profit accounts of a closing.

#### Scenario: Archived account is listed
- **WHEN** the accounts page renders the project's accounts
- **THEN** archived accounts are shown

#### Scenario: Archived account cannot be selected
- **WHEN** the user books a transaction, sets up a monthly closing or closes a period
- **THEN** archived accounts are not offered as choices
