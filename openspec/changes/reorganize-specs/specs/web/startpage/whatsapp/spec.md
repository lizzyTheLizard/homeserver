## MODIFIED Requirements

### Requirement: The page follows the connection status

While the account is not connected, the page SHALL poll the connection status every second until it changes and then reload the data, and it SHALL report a closed connection and a failed action to the user.

#### Scenario: Status changes refresh the page
- **WHEN** the connection status changes while the page is open
- **THEN** the page reloads the current data

#### Scenario: Closed connection is reported
- **WHEN** the WhatsApp connection is closed
- **THEN** the page reports that the connection is closed

#### Scenario: Action failure is reported
- **WHEN** a send, archive or disconnect action fails
- **THEN** the page shows the error

### Requirement: The page reaches WhatsApp from the web application

The start page's WhatsApp server actions SHALL call the WAHA service directly from inside the web application for the signed-in user, so that WAHA and its API key are never reached by the browser and no companion service sits in between.

#### Scenario: WhatsApp calls are proxied
- **WHEN** the start page loads chats, messages or performs a WhatsApp action
- **THEN** the web application calls WAHA for the signed-in user

#### Scenario: A request without a session is refused
- **WHEN** a WhatsApp action is invoked without a valid session carrying the start page application
- **THEN** it is rejected and WAHA is not called

#### Scenario: Browser never sees the key
- **WHEN** the start page is served to a browser
- **THEN** neither the WAHA API key nor the WAHA address is part of the response

### Requirement: Each user has their own WAHA session

The web application SHALL use one WAHA session per signed-in user, named deterministically from a hash of the user's email, SHALL create and start it on first use, SHALL start or restart it when it is stopped or failed, and SHALL never read or act on another user's session.

#### Scenario: First use creates the user's session
- **WHEN** a user opens the WhatsApp area for the first time
- **THEN** a WAHA session for that user is created and started and the page shows its QR code

#### Scenario: A stopped or failed session is brought back
- **WHEN** a user opens the WhatsApp area and their session is stopped or failed
- **THEN** the session is started or restarted

#### Scenario: Users are isolated
- **WHEN** two users use WhatsApp
- **THEN** each sees only the chats and messages of their own session

### Requirement: Chats and messages are read live from WAHA

The web application SHALL list the user's chats, including archived and old chats, with their archived flag, group flag and last-message time, and a chat's text messages from WAHA at the time of the request, without keeping its own copy. Status broadcasts and messages without text SHALL be left out.

#### Scenario: Archived chats are listed as archived
- **WHEN** the chats of a user with archived chats are requested
- **THEN** every archived chat is listed with the archived flag set and all other chats with it unset

#### Scenario: Old chats are listed
- **WHEN** the user has a chat whose last message is months old
- **THEN** that chat is listed with its last-message time

#### Scenario: Messages are read per chat
- **WHEN** a chat's messages are requested
- **THEN** its text messages are returned oldest first with sender name, own-message flag and time

### Requirement: Send, archive and disconnect act through WAHA

The web application SHALL send a text message, archive or unarchive a chat, and disconnect by logging the session out and deleting it, each through WAHA's API for the user's own session, and SHALL surface a failed WAHA call as an error.

#### Scenario: Message is sent through WAHA
- **WHEN** the user sends a reply
- **THEN** WAHA sends the text to that chat from the user's session

#### Scenario: Disconnect logs out
- **WHEN** the user disconnects
- **THEN** the WAHA session is logged out and removed and the page returns to the pairing state

#### Scenario: WAHA failure is reported
- **WHEN** a WAHA call fails or WAHA is unreachable
- **THEN** the action fails with an error the page shows

## REMOVED Requirements

### Requirement: WAHA is only reachable with its API key
**Reason**: Describes the WAHA container and its network exposure, which belong to infrastructure; the browser-never-sees-the-key part stays in "The page reaches WhatsApp from the web application".
**Migration**: Moves to infrastructure/app (WAHA runtime and API key); no change needed here.

### Requirement: The page offers a disconnect
**Reason**: Duplicate of the disconnect behaviour in "Send, archive and disconnect act through WAHA"; the "no full sync" clause is trivia since no sync exists any more.
**Migration**: Covered by "Send, archive and disconnect act through WAHA".
