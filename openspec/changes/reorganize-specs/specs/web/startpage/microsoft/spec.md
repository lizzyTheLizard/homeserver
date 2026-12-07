## MODIFIED Requirements

### Requirement: Microsoft data is read and changed in the web application

The start page's Microsoft server actions SHALL read and change the user's Microsoft data inside the web application, using the signed-in session of the request, and SHALL report a failure by logging it and by answering the caller with an error. The web application SHALL keep the user's Microsoft token in its own database table and SHALL refresh it shortly before it expires.

#### Scenario: Status is read from the assistant
- **WHEN** the Microsoft page loads
- **THEN** the connection status, mail, tasks and events are read by the web application itself

#### Scenario: Assistant failure is logged and reported
- **WHEN** reading or changing Microsoft data fails
- **THEN** the failure is logged and the caller receives an error

#### Scenario: The token is stored by the web application
- **WHEN** a user connects their account
- **THEN** the token is stored in the web application's database and survives a restart

#### Scenario: An expiring token is refreshed
- **WHEN** the stored access token expires within about a minute
- **THEN** it is refreshed with the refresh token and the new token is stored

### Requirement: Mail, tasks and events are shown once all three are connected

The Microsoft page SHALL show the mail list, the open task list and the calendar events once mail, tasks and calendar are all connected.

#### Scenario: Connected account shows all sections
- **WHEN** mail, tasks and calendar are all connected
- **THEN** the mail, task and calendar sections are shown, the task section without completed tasks

#### Scenario: Mail list shows sender, subject and date
- **WHEN** the mail section renders
- **THEN** each message shows its sender, subject, received time and read and focused flags, most recent first, with a search over the list

## ADDED Requirements

### Requirement: Microsoft data is kept current while in use

The web application SHALL keep each user's mail, tasks and calendar in memory, refresh them from Microsoft every 15 seconds through change tracking while the user's data is in use, and drop them after 5 minutes without use, so that the next access starts in the connecting state.

#### Scenario: Data is refreshed while in use
- **WHEN** the Microsoft page or the assistant keeps using the user's data
- **THEN** changes made in Microsoft appear within about 15 seconds

#### Scenario: Idle data is dropped
- **WHEN** nobody has used the user's Microsoft data for 5 minutes
- **THEN** the in-memory copy is released and the next access reloads it
