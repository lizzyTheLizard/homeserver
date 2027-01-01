# web/assistant/microsoft Specification

## Purpose

Defines the Microsoft area of the assistant application: connecting the user's Microsoft account and showing their mail, tasks and calendar events.

## Requirements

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

- **WHEN** the connection is about to expire
- **THEN** the connection is renewed and stays connected

### Requirement: Mail, tasks and events are shown when all three are connected

The Microsoft page SHALL show the mail list, the open task list and the calendar events once mail, tasks and calendar are all connected. The mail list SHALL show each message's sender, subject, received time and read and focus flags, most recent first.

#### Scenario: Connected account shows all sections

- **WHEN** mail, tasks and calendar are all connected
- **THEN** the mail, task and calendar sections are shown, the task section without completed tasks

#### Scenario: Mail list shows its columns

- **WHEN** the mail section renders
- **THEN** each message shows its sender, subject, received time and read and focus flags, most recent first

### Requirement: A partially connected account shows a connecting state

While the Microsoft account is connected but mail, tasks or calendar is not yet ready, the page SHALL show a connecting state, SHALL poll the connection status until all three are ready, and SHALL reload the page once they are. If any part reports an error, the page SHALL report the failed connection with its reason instead of the connecting state.

#### Scenario: Connecting state polls until ready

- **WHEN** the account is connected but one of mail, tasks and calendar is not ready
- **THEN** the page shows a connecting state, keeps polling and reloads once all three are ready

#### Scenario: Connection error is reported

- **WHEN** one of mail, tasks and calendar reports an error
- **THEN** the page reports that the connection to Microsoft failed, and which part failed and why

### Requirement: Opening a mail message shows its details

Selecting a message SHALL load that message's full content and show it in a sidebar.

#### Scenario: Message details open in a sidebar

- **WHEN** the user selects a mail message
- **THEN** the message's full content is loaded and shown in a sidebar

### Requirement: The user connects and disconnects the Microsoft account

The page SHALL offer to connect the account by sending the browser to the Microsoft sign-in address for this application, completing the connection when the browser returns from the sign-in, and to disconnect a connected account.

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

### Requirement: The calendar section lists every calendar of the account

The calendar connection SHALL list every calendar of the account, including calendars for which Microsoft reports no owner.

#### Scenario: Calendar list contains a calendar without an owner

- **WHEN** Microsoft returns a calendar list in which one or more calendars have no owner
- **THEN** the calendar connection becomes connected and all calendars are listed

### Requirement: Changes made in Microsoft appear without reconnecting

Changes made in Microsoft SHALL appear in the page and in the assistant's answers without the user reconnecting the account.

#### Scenario: Changes appear without reconnecting

- **WHEN** something changes in Microsoft
- **THEN** the page and the assistant show the change

### Requirement: Times from Microsoft are read whatever time zone they name

The web application SHALL read every well-formed time from Microsoft, whatever time zone name accompanies it. A time that states its own UTC offset SHALL be read with that offset. A time with a zone name the application does not know SHALL be read as UTC, and the name SHALL be logged and shown as a problem.

#### Scenario: Microsoft's own UTC zone name

- **WHEN** Microsoft returns an event whose times are marked with `tzone://Microsoft/Utc`
- **THEN** the calendar connection becomes connected and the event is shown at the corresponding UTC time

#### Scenario: Windows zone name

- **WHEN** Microsoft returns a time without offset in the zone `W. Europe Standard Time`
- **THEN** it is read as local time of that zone

#### Scenario: Unknown zone name

- **WHEN** Microsoft returns a time without offset with a zone name the application does not know
- **THEN** it is read as UTC, and the zone name is logged and shown on the Microsoft page

### Requirement: An unreadable item does not hide the others

When a single calendar, event, task list, task or mail message from Microsoft cannot be read, the web application SHALL leave out that item, log it, show it as a problem and show all others. The connection SHALL NOT report an error because of it.

#### Scenario: One event cannot be read

- **WHEN** Microsoft returns several events and one of them has an unreadable time
- **THEN** the calendar connection becomes connected, the other events are shown and the skipped event is logged and named on the Microsoft page

### Requirement: The user is informed about problems with Microsoft data

Once mail, tasks and calendar are connected, or when one of them reports an error, the Microsoft page SHALL show every current problem with the user's Microsoft data, naming the affected area and what happened. The problems SHALL be read when the page loads, like its mail, tasks and events.

#### Scenario: Current problems are shown on load

- **WHEN** the Microsoft page loads with all three connected, or with a failed connection, while there are problems
- **THEN** the page shows them

#### Scenario: A resolved problem is gone on the next load

- **WHEN** the affected data has since been read successfully and the page is loaded again
- **THEN** the page no longer shows the problem

#### Scenario: A user action fails

- **WHEN** opening a message or disconnecting the account fails
- **THEN** the page tells the user that the action failed
