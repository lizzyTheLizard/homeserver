## MODIFIED Requirements

### Requirement: The dashboard summarizes configuration and usage

The dashboard SHALL show a configuration card (database name, application URL and sign-in client, linked to their external consoles) that links to the configuration page, and a metrics card that links to the metrics page and shows the memory in use together with the day and last-30-days counts of CoEditor commands and cash transactions.

#### Scenario: Metrics summary is shown
- **WHEN** the dashboard opens
- **THEN** memory, CoEditor command counts and cash transaction counts for the day and the last 30 days are shown

#### Scenario: Configuration summary is shown
- **WHEN** the dashboard opens
- **THEN** the database name, application URL and sign-in client are shown, and the card links to the configuration page

### Requirement: The config page shows the current environment with secrets masked

The config page SHALL list the running instance's environment entries grouped into categories, SHALL mask the value of every entry whose name contains PASSWORD, SECRET, KEY, TOKEN, CREDENTIAL or DB_CONNECTION_STRING (case-insensitive), SHALL shorten values longer than eighty characters behind a control that reveals the full value, and SHALL offer a filter over names and values with a toggle to reveal secrets.

#### Scenario: Secret values are masked by default
- **WHEN** the config page opens
- **THEN** entries whose name matches the secret pattern show a mask instead of their value

#### Scenario: Secrets can be revealed
- **WHEN** the user activates the show-secrets control
- **THEN** the secret values become visible

#### Scenario: Long values are shortened
- **WHEN** an entry's value is longer than eighty characters
- **THEN** it is shown shortened with a control to reveal the full value

#### Scenario: Filtering narrows the list
- **WHEN** the user types into the filter
- **THEN** only entries whose name or value contains the text remain listed
