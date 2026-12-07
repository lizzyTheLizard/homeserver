## MODIFIED Requirements

### Requirement: The assistant opens with a greeting and a context summary

The assistant's first message of a conversation SHALL greet the user according to the time of day of the web application's clock and summarize the context it has gathered — the weather for the user's location, the Microsoft connection and counts, and the WhatsApp connection and the number of unarchived chats — and SHALL follow it with the actions that follow from that context.

#### Scenario: Opening message greets and summarizes
- **WHEN** a conversation starts
- **THEN** the assistant greets the user and summarizes the weather, the Microsoft state and the WhatsApp state

#### Scenario: Actions are offered
- **WHEN** the opening message is complete
- **THEN** the actions that follow from it are offered as selectable controls

#### Scenario: Microsoft is not connected
- **WHEN** the user has not connected a Microsoft account
- **THEN** the opening message says at once that Microsoft is not connected, without waiting for the Microsoft startup wait, and offers no Microsoft actions

#### Scenario: Microsoft is not ready in time
- **WHEN** the Microsoft data is not ready within the startup wait of about 30 seconds
- **THEN** the opening message reports that the Microsoft services are not connected in time and offers no Microsoft actions

#### Scenario: WhatsApp is not connected
- **WHEN** the user's WhatsApp account is not connected
- **THEN** the opening message says that WhatsApp is not connected and offers no WhatsApp action

#### Scenario: Context gathering fails
- **WHEN** gathering the opening context fails
- **THEN** the response carries an error event instead of an opening message

## ADDED Requirements

### Requirement: The assistant can change the user's data through tools

The assistant SHALL have tools to send and archive Outlook mail, to create calendar events, to create, update and complete tasks, and to send WhatsApp messages and archive chats, each acting on the signed-in user's own accounts. The skills instruct the model to get the user's confirmation first for sending; the tools do not enforce it.

#### Scenario: A task is created on request
- **WHEN** the user asks the assistant to create a task
- **THEN** the assistant creates it in the user's Microsoft To Do through its tool

#### Scenario: Confirmation is a model instruction
- **WHEN** the assistant is about to send an email or a WhatsApp message
- **THEN** its skill instructs it to present a draft and wait for approval, while the send tool itself performs no such check

### Requirement: The assistant formats its answers consistently

The assistant SHALL be instructed to answer in Markdown without tables, to write times as HH:MM, dates as DD.MM.YYYY and temperatures in Celsius, and to return drafts in an editable block that the chat shows as editable text. These are instructions to the model, not checks the application performs.

#### Scenario: Drafts are editable
- **WHEN** the assistant presents a draft message
- **THEN** it is shown in an editable block the user can change and send back
