# Spec Delta

## MODIFIED Requirements

### Requirement: The assistant reads and changes the user's data through tools

The assistant SHALL be able to read and act on the user's Microsoft mail, tasks and calendar and the user's WhatsApp chats, and to look up the weather and the location of a named place, each acting on the signed-in user's own accounts. It SHALL use the assistant application's tools for every user of the start page, whether or not they are granted that application, and SHALL run them without the tool approval of the assistant application's chat.

#### Scenario: A question is answered from the user's data

- **WHEN** the user asks about their mail, tasks, calendar, the weather or their WhatsApp chats
- **THEN** the assistant reads the data through its tools and answers from it

#### Scenario: A task is created on request

- **WHEN** the user asks the assistant to create a task
- **THEN** the assistant creates it in the user's Microsoft To Do through its tool

#### Scenario: A WhatsApp message is sent as plain text

- **WHEN** the assistant sends a WhatsApp message
- **THEN** the message is sent as plain text to the requested chat from the user's own WhatsApp account

#### Scenario: A user without the assistant application

- **WHEN** a user who is not granted the assistant application asks the start page assistant about their mail
- **THEN** the assistant reads it through its tools as for any other user

## REMOVED Requirements

### Requirement: The assistant's WhatsApp tools return only recent messages

**Reason**: The tools are owned by the assistant application and the behaviour is specified there.
**Migration**: See `web/assistant/chat`; the behaviour is unchanged for both chats.
