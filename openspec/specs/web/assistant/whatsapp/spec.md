# web/assistant/whatsapp Specification

## Purpose

Defines the WhatsApp area of the assistant application: pairing the account, listing chats, reading and replying to messages and archiving chats, with a separate WhatsApp account per user.

## Requirements

### Requirement: The page pairs the account by QR code

While the WhatsApp account is not paired, the page SHALL show a QR code to scan together with the instructions for linking a device. It SHALL start the user's WhatsApp session when the user opens the area for the first time or when the session was stopped or failed.

#### Scenario: QR code is shown when pairing is needed

- **WHEN** the account needs authentication
- **THEN** the page shows a QR code and the instructions to link a device from the phone

#### Scenario: First use starts pairing

- **WHEN** a user opens the WhatsApp area for the first time
- **THEN** the session is started and the page shows its QR code

#### Scenario: A stopped or failed session is brought back

- **WHEN** a user opens the WhatsApp area and their session is stopped or failed
- **THEN** the session is started again and the page shows the pairing or connection state

### Requirement: The page lists the account's chats with their state

The page SHALL list the account's chats with their name, whether they are a group, whether they are archived and the time of their last message, and a control to disconnect the account.

#### Scenario: Chats are listed with their state

- **WHEN** the account is connected
- **THEN** the chats are listed with name, group flag, archived flag and last-message time

#### Scenario: Archived chats are listed as archived

- **WHEN** the account has archived chats
- **THEN** every archived chat is listed with the archived flag set and all other chats with it unset

#### Scenario: The account can be disconnected

- **WHEN** the user uses the disconnect control
- **THEN** the account is disconnected and the page returns to the pairing state

### Requirement: A chat opens its messages and can be replied to or archived

Selecting a chat SHALL show that chat's text messages with sender name, own-message flag and time, SHALL let the user send a plain-text reply, and SHALL let the user toggle the chat's archived state.

#### Scenario: Messages without text are not shown

- **WHEN** a chat contains messages without text
- **THEN** those messages are not shown

#### Scenario: Chat messages are shown

- **WHEN** the user selects a chat
- **THEN** that chat's messages are loaded and shown with sender name, own-message flag and time, most recent at the bottom

#### Scenario: Sending a reply

- **WHEN** the user sends a non-empty reply in a chat
- **THEN** the message is sent to that chat and the chat's messages are reloaded

#### Scenario: Sending is disabled without text

- **WHEN** the reply is empty or whitespace-only
- **THEN** the send control is disabled

#### Scenario: Archiving and unarchiving

- **WHEN** the user toggles the chat's archived state
- **THEN** the chat is archived or unarchived accordingly and the list is refreshed

### Requirement: The page follows the connection status

While the account is not connected, the page SHALL poll the connection status until it changes and then reload the data, SHALL show that WhatsApp is starting while the session starts, and SHALL report a closed connection and a failed action or an unreachable WhatsApp service to the user. A closed connection is a stopped, missing or failed session.

#### Scenario: Status changes refresh the page

- **WHEN** the connection status changes while the page is open
- **THEN** the page reloads the current data

#### Scenario: Starting is shown

- **WHEN** the WhatsApp session is starting
- **THEN** the page shows that WhatsApp is starting

#### Scenario: Closed connection is reported

- **WHEN** the WhatsApp connection is closed
- **THEN** the page reports that the connection is closed

#### Scenario: Action failure is reported

- **WHEN** a send, archive or disconnect action fails, or the WhatsApp service is unreachable
- **THEN** the page shows the error

### Requirement: Each user has their own WhatsApp account

Each signed-in user SHALL have a WhatsApp session separate from every other user's, and every read and action SHALL apply to that user's own session only.

#### Scenario: Users are isolated

- **WHEN** two users use WhatsApp
- **THEN** each sees only the chats and messages of their own account

### Requirement: Messages without a time do not block a chat
The system SHALL load a chat's messages when WhatsApp reports no time for some of them, and SHALL show such a message with text without a time.

#### Scenario: A message has no time
- **WHEN** a chat contains a text message without a time
- **THEN** all text messages are loaded and that message is shown without a time

### Requirement: Messages are named after their sender
The system SHALL name a received message after the sender's contact, preferring the saved name over the push name, and SHALL name the user's own messages "Me". Without a contact name it SHALL use the name sent with the message, else the sender's number without the WhatsApp suffix.

#### Scenario: Sender is a contact
- **WHEN** a message comes from a contact
- **THEN** it is shown with the contact's saved name, or its push name if none is saved

#### Scenario: Group message
- **WHEN** a group member who is a contact writes in a group
- **THEN** the message is shown with that member's name, not the group's

#### Scenario: Sender is identified by a hidden ID
- **WHEN** WhatsApp reports the sender by a hidden ID (LID) that belongs to a known number
- **THEN** the message is named as if it came from that number

#### Scenario: Sender is not a contact
- **WHEN** a sender has no contact name
- **THEN** the message shows the name sent with it, or the number if none was sent

#### Scenario: Own message
- **WHEN** a message was sent by the user
- **THEN** its sender name is "Me"

### Requirement: A failed message load is reported
The system SHALL show the error in the chat panel when a chat's messages cannot be loaded or reloaded.

#### Scenario: Loading fails
- **WHEN** the WhatsApp service fails while a chat's messages are loaded
- **THEN** the chat panel shows the error
