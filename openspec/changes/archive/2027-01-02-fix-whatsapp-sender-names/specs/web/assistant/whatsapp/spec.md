# Spec Delta

## ADDED Requirements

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
