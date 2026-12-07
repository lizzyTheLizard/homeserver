# Spec Delta

## ADDED Requirements

### Requirement: The chat runs over HTTP requests
The web application SHALL run the chat through a start-page chat endpoint. A request starting a conversation SHALL carry the user's location and a request continuing it SHALL carry the conversation's identifier and the user's message. Each request SHALL be answered with the streamed events of that request.

#### Scenario: A new conversation is started
- **WHEN** a signed-in user's request starts a conversation with their location
- **THEN** the response identifies the new conversation and streams its opening message

#### Scenario: A message continues a conversation
- **WHEN** a request carries a known conversation identifier and a message
- **THEN** the response streams the answer to that message

#### Scenario: An invalid request is refused
- **WHEN** the request body is not a valid start or message request
- **THEN** the endpoint answers with a bad-request status

### Requirement: The assistant offers skills and loads them on demand
The assistant SHALL offer each available skill by its name and description and, before acting on a skill's topic, SHALL load that skill's instructions.

#### Scenario: Skills are discovered

- **WHEN** a conversation starts
- **THEN** every skill that has a name and a description is offered to the assistant with them

#### Scenario: An incomplete skill is not offered

- **WHEN** a skill has no name or no description
- **THEN** it is not offered to the assistant

#### Scenario: Loading a skill returns its instructions

- **WHEN** the assistant loads a skill
- **THEN** it receives the skill's instructions

### Requirement: The assistant answers from the user's services through tools
The assistant SHALL answer questions about the user's Microsoft mail, tasks and calendar, the weather and the user's WhatsApp chats from tools that read the real data.

#### Scenario: Microsoft tools answer a question

- **WHEN** the user asks about their mail, tasks or calendar
- **THEN** the assistant reads the user's Microsoft data through its tools and answers from it

#### Scenario: Weather tools answer a question

- **WHEN** the user asks about the weather
- **THEN** the assistant answers for the user's location

#### Scenario: WhatsApp tools answer a question

- **WHEN** the user asks about their WhatsApp chats
- **THEN** the assistant answers from the user's chats and messages

### Requirement: The assistant reads only recent WhatsApp messages
The tool that returns a chat's messages and the WhatsApp overview SHALL return only the messages from the last 24 hours, or from the last 7 days, or from the last 30 days, whichever window first contains messages.

#### Scenario: The narrowest window with messages is used

- **WHEN** a chat has messages from the last 24 hours and older ones
- **THEN** only the messages from the last 24 hours are returned

#### Scenario: A wider window is used when the narrower ones are empty

- **WHEN** a chat's newest message is two days old
- **THEN** the messages from the last 7 days are returned

#### Scenario: An old chat yields no messages

- **WHEN** the chat's newest message is older than 30 days
- **THEN** no messages are returned

### Requirement: The assistant can change the user's data through tools
The assistant SHALL have tools to send and archive Outlook mail, including archiving all mail from a sender, to create calendar events, to create, update and complete tasks, and to send plain-text WhatsApp messages and archive chats, each acting on the signed-in user's own accounts.

#### Scenario: A task is created on request

- **WHEN** the user asks the assistant to create a task
- **THEN** the assistant creates it in the user's Microsoft To Do through its tool

#### Scenario: A WhatsApp message is sent as text

- **WHEN** the assistant sends a WhatsApp message
- **THEN** the message is sent as plain text to the chat of the user's own account

## MODIFIED Requirements

### Requirement: Conversations live in memory for a limited time
A conversation SHALL be kept by the web application for an idle lifetime of five minutes that is renewed by each request and does not run out while an answer is being produced, SHALL belong to the user who started it, and SHALL be discarded afterwards or when the web application restarts. A request for a conversation that is unknown, expired or belongs to another user SHALL be answered as gone, and a second message while an answer is still being produced SHALL be refused as a conflict.

#### Scenario: An expired conversation is gone
- **WHEN** a message arrives for a conversation idle beyond its lifetime
- **THEN** the endpoint answers that the conversation is gone

#### Scenario: Another user's conversation is gone
- **WHEN** a user sends a message with the identifier of a conversation started by another user
- **THEN** the endpoint answers that the conversation is gone

#### Scenario: Concurrent messages are refused
- **WHEN** a message arrives while the previous answer of the same conversation is still streaming
- **THEN** the endpoint answers with a conflict status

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
- **THEN** the response carries an error event instead of an opening message and the conversation is discarded

### Requirement: The assistant offers next actions after an answer
After an answer, the assistant SHALL derive the next actions the user can take from the conversation, SHALL offer only actions that are executable with the available tools, and SHALL offer none when no action applies.

#### Scenario: Next actions follow the answer
- **WHEN** an answer has finished
- **THEN** the response ends with the applicable action labels, which the client shows as selectable controls

#### Scenario: No applicable action
- **WHEN** no next action follows from the conversation
- **THEN** the assistant offers no actions

### Requirement: The model runs within bounded limits
The assistant SHALL bound each answer to at most 10 tool steps and 2048 output tokens, so a single answer cannot run unbounded.

#### Scenario: Tool iterations are bounded

- **WHEN** the model keeps requesting tool calls
- **THEN** the answer stops after 10 steps

#### Scenario: Output length is bounded

- **WHEN** the model produces a long answer
- **THEN** the answer is truncated at 2048 output tokens

## REMOVED Requirements

### Requirement: The chat runs over authenticated HTTP requests
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The assistant loads a skill before acting on its topic
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The assistant uses the user's services through tools
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The assistant only sends plain text and never rewrites WhatsApp messages
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: WhatsApp reply drafts are grounded in the chat's recent messages
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: A WhatsApp message is sent only after the user approves the final draft
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Drafts mirror the chat's language and omit greetings and farewells
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
