# Spec Delta

## ADDED Requirements

### Requirement: Microsoft data is shown for the signed-in user
The Microsoft page SHALL show the signed-in user's Microsoft data and SHALL report a failed read or change as an error.

#### Scenario: The signed-in user's data is shown

- **WHEN** the Microsoft page loads
- **THEN** the connection status, mail, tasks and events of the signed-in user are shown

#### Scenario: A failed read or change is reported

- **WHEN** reading or changing Microsoft data fails
- **THEN** an error is reported

### Requirement: The Microsoft connection stays usable
The user's Microsoft connection SHALL stay usable without connecting again, also after a restart of the web application, and SHALL be renewed before it expires.

#### Scenario: The connection survives a restart

- **WHEN** a user has connected their account and the web application restarts
- **THEN** the account is still connected

#### Scenario: An expiring token is renewed

- **WHEN** the stored access token is about to expire
- **THEN** it is renewed with the refresh token and the new token is stored

### Requirement: Mail, tasks and events are shown when all three are connected
The Microsoft page SHALL show the mail list, the open task list and the calendar events once mail, tasks and calendar are all connected. The mail list SHALL show each message's sender, subject, received time and read and focused flags, most recent first.

#### Scenario: Connected account shows all sections

- **WHEN** mail, tasks and calendar are all connected
- **THEN** the mail, task and calendar sections are shown, the task section without completed tasks

#### Scenario: Mail list shows its columns

- **WHEN** the mail section renders
- **THEN** each message shows its sender, subject, received time and read and focused flags, most recent first

### Requirement: Microsoft changes appear while the data is in use
Changes made in Microsoft SHALL show up in the page and in the assistant's answers while the user keeps using them, without connecting again.

#### Scenario: Changes appear while in use

- **WHEN** the Microsoft page or the assistant keeps using the user's data and something changes in Microsoft
- **THEN** the change is shown without a new connection

## MODIFIED Requirements

### Requirement: A partially connected account shows a connecting state
While the Microsoft account is connected but mail, tasks or calendar is not yet ready, the page SHALL show a connecting state, SHALL poll the connection status until all three are ready, and SHALL reload the page once they are. If any part reports an error, the page SHALL report the failed connection instead of polling.

#### Scenario: Connecting state polls until ready

- **WHEN** the account is connected but one of mail, tasks and calendar is not ready
- **THEN** the page shows a connecting state, polls until then and reloads when all three become ready

#### Scenario: Connection error is reported

- **WHEN** one of mail, tasks and calendar reports an error
- **THEN** the page reports that the connection to Microsoft failed

## REMOVED Requirements

### Requirement: Microsoft data is read and changed in the web application
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Mail, tasks and events are shown once all three are connected
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
