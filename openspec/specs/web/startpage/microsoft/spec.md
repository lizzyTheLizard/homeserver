# web/startpage/microsoft Specification

## Purpose

Defines the Microsoft area of the start page: connecting the user's Microsoft account and showing their mail, tasks and calendar events.

## Requirements

### Requirement: Microsoft data is read and changed for the signed-in user

The Microsoft page SHALL read and change the signed-in user's Microsoft data and SHALL report a failure by answering the caller with an error.

#### Scenario: Status is read by the web application

- **WHEN** the Microsoft page loads
- **THEN** the connection status, mail, tasks and events of the signed-in user are shown

#### Scenario: A failed read or change is reported

- **WHEN** reading or changing Microsoft data fails
- **THEN** the caller receives an error

### Requirement: The Microsoft token is stored and refreshed

The web application SHALL store the user's Microsoft token so that it survives a restart and SHALL refresh it shortly before it expires.

#### Scenario: The token is stored

- **WHEN** a user connects their account
- **THEN** the token is stored and still available after a restart of the web application

#### Scenario: An expiring token is refreshed

- **WHEN** the stored access token expires within about a minute
- **THEN** it is refreshed with the refresh token and the new token is stored

### Requirement: Mail, tasks and events are shown once all three are connected

The Microsoft page SHALL show the mail list, the open task list and the calendar events once mail, tasks and calendar are all connected. The mail list SHALL show each message's sender, subject, received time and read and focused flags, most recent first, with a search over the list.

#### Scenario: Connected account shows all sections
- **WHEN** mail, tasks and calendar are all connected
- **THEN** the mail, task and calendar sections are shown, the task section without completed tasks

#### Scenario: Mail list shows sender, subject and date
- **WHEN** the mail section renders
- **THEN** each message shows its sender, subject, received time and read and focused flags, most recent first, with a search over the list

### Requirement: A partially connected account shows a connecting state

While the Microsoft account is connected but mail, tasks or calendar is not yet ready, the page SHALL show a connecting state, SHALL poll the connection status every second until all three are ready, and SHALL reload the page once they are. If any part reports an error, the page SHALL report the failed connection instead of polling.

#### Scenario: Connecting state polls until ready
- **WHEN** the account is connected but one of mail, tasks and calendar is not ready
- **THEN** the page shows a connecting state, polls once per second and reloads when all three become ready

#### Scenario: Connection error is reported
- **WHEN** one of mail, tasks and calendar reports an error
- **THEN** the page reports that the connection to Microsoft failed

### Requirement: Opening a mail message shows its details

Selecting a message SHALL load that message's full content and show it in a sidebar.

#### Scenario: Message details open in a sidebar
- **WHEN** the user selects a mail message
- **THEN** the message's full content is loaded and shown

### Requirement: The user connects and disconnects the Microsoft account

The page SHALL offer to connect the account by sending the browser to the Microsoft sign-in address for this application, completing the connection on return by exchanging the callback in the web application, and to disconnect a connected account.

#### Scenario: Connecting redirects to sign-in
- **WHEN** the user activates connect
- **THEN** the browser is sent to the Microsoft sign-in address for this application

#### Scenario: Returning from sign-in completes the connection
- **WHEN** the browser returns to the page's Microsoft callback address
- **THEN** the web application completes the connection for the signed-in user and the browser is sent back to the Microsoft page

#### Scenario: Failed callback is reported
- **WHEN** the callback cannot complete the connection and the account is not connected
- **THEN** the Microsoft page reports the error it was returned with

#### Scenario: Disconnecting clears the connection
- **WHEN** the user activates disconnect
- **THEN** the connection is removed and the page reloads without the Microsoft data

### Requirement: Calendars without an owner are supported

The calendar connection SHALL succeed and list every calendar of the account even when Microsoft reports no owner for some calendars. A calendar without an owner SHALL be shown and exposed with an empty owner name and address.

#### Scenario: Calendar list contains a calendar without an owner
- **WHEN** Microsoft returns a calendar list in which one or more calendars have no owner
- **THEN** the calendar connection becomes connected, all calendars are listed, and the calendars without an owner have an empty owner name and address

### Requirement: Microsoft data is kept current while in use

The web application SHALL keep each user's mail, tasks and calendar in memory, refresh them from Microsoft every 15 seconds through change tracking while the user's data is in use, and drop them after 5 minutes without use, so that the next access starts in the connecting state.

#### Scenario: Data is refreshed while in use
- **WHEN** the Microsoft page or the assistant keeps using the user's data
- **THEN** changes made in Microsoft appear within about 15 seconds

#### Scenario: Idle data is dropped
- **WHEN** nobody has used the user's Microsoft data for 5 minutes
- **THEN** the in-memory copy is released and the next access reloads it
