# Spec Delta

## MODIFIED Requirements

### Requirement: The dashboard summarizes configuration and usage
The dashboard SHALL show a configuration card (database name, application URL and sign-in client, linked to their external consoles) that links to the configuration page, and a metrics card that links to the metrics page and shows the memory in use together with the last-24-hours and last-30-days counts of CoEditor commands and cash transactions.

#### Scenario: Metrics summary is shown

- **WHEN** the dashboard opens
- **THEN** memory, CoEditor command counts and cash transaction counts for the last 24 hours and the last 30 days are shown

#### Scenario: Configuration summary is shown

- **WHEN** the dashboard opens
- **THEN** the database name, application URL and sign-in client are shown, linked to their external consoles, and the card links to the configuration page

### Requirement: Metrics report CoEditor and cash usage counts
The metrics page SHALL show, across all users, the totals of CoEditor users with templates, discussions and commands and of cash users, projects, accounts and transactions, together with the recent activity of both applications.

#### Scenario: CoEditor counts are shown

- **WHEN** the metrics page opens
- **THEN** the number of users with CoEditor templates, the discussion and command totals and the discussions and commands of the last 24 hours are shown

#### Scenario: Cash counts are shown

- **WHEN** the metrics page opens
- **THEN** the cash user, project, account and transaction counts are shown, with the transactions of the last 24 hours, the last 30 days and the current calendar month

### Requirement: The config page shows the current environment with secrets masked
The config page SHALL list the running instance's environment entries grouped into categories, mask the values of secret entries, shorten long values and offer a filter with a toggle to reveal secrets.

#### Scenario: Secret values are masked by default

- **WHEN** the config page opens
- **THEN** entries whose name suggests a secret (for example a password, key or token) show a mask instead of their value

#### Scenario: Secrets can be revealed

- **WHEN** the user activates the reveal control
- **THEN** the secret values become visible

#### Scenario: Long values are shortened

- **WHEN** an entry's value is long
- **THEN** it is shown shortened with a control to reveal the full value

#### Scenario: Filtering narrows the list

- **WHEN** the user types into the filter
- **THEN** only entries whose name or value contains the text remain listed

### Requirement: Cash administration manages projects across all users
The cash administration SHALL list every user's projects and SHALL let the administrator create, change (name, owner and archived flag) and delete them, including assigning a project to a different owner by e-mail address; deleting a project SHALL also delete its accounts, transactions, ledger entries, closings and monthly closings.

#### Scenario: All projects are listed

- **WHEN** the administrator opens the cash administration
- **THEN** the projects of all users are listed

#### Scenario: A project is created for a user

- **WHEN** the administrator saves a new project with an owner
- **THEN** the project exists for that owner

#### Scenario: A project is moved to another owner

- **WHEN** the administrator saves an existing project with a different owner
- **THEN** the project belongs to the new owner

#### Scenario: Deleting requires confirmation

- **WHEN** the administrator activates delete for a project
- **THEN** a confirmation is shown and nothing is deleted until the administrator confirms

#### Scenario: Project deletion deletes its books

- **WHEN** the administrator deletes a project that has accounts and transactions
- **THEN** the project and its accounts, transactions, ledger entries, closings and monthly closings are gone

## REMOVED Requirements

### Requirement: Admin requires the administrator identity
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Metrics reflect the state when the page is requested
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
