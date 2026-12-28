# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: A partially connected account shows a connecting state

While the Microsoft account is connected but mail, tasks or calendar is not yet ready, the page SHALL show a connecting state, SHALL poll the connection status until all three are ready, and SHALL reload the page once they are. If any part reports an error, the page SHALL report the failed connection with its reason instead of the connecting state.

#### Scenario: Connecting state polls until ready

- **WHEN** the account is connected but one of mail, tasks and calendar is not ready
- **THEN** the page shows a connecting state, keeps polling and reloads once all three are ready

#### Scenario: Connection error is reported

- **WHEN** one of mail, tasks and calendar reports an error
- **THEN** the page reports that the connection to Microsoft failed, and which part failed and why
