# Spec Delta

## ADDED Requirements

### Requirement: The chat runs over HTTP requests
The web application SHALL run the chat through the chat endpoint of the start page. A request starting a conversation SHALL carry the user's location and a request continuing it SHALL carry the conversation's identifier and the user's message. Each request SHALL be answered with the streamed events of that request.

#### Scenario: A new conversation is started

- **WHEN** a signed-in user's request starts a conversation with their location
- **THEN** the response identifies the new conversation and streams its opening message

#### Scenario: A message continues a conversation

- **WHEN** a request carries a known conversation identifier and a message
- **THEN** the response streams the answer to that message

#### Scenario: An invalid request is refused

- **WHEN** the request body is not a valid start or message request
- **THEN** the endpoint answers with a bad-request status

### Requirement: A conversation belongs to its user and can end
A conversation SHALL belong to the user who started it and SHALL end after a period without use, except while an answer is being produced. A request for an unknown, ended or foreign conversation SHALL be answered as gone, and a second message while an answer is still being produced SHALL be refused as a conflict.

#### Scenario: An ended conversation is gone

- **WHEN** a message arrives for a conversation that has ended after a period without use
- **THEN** the endpoint answers that the conversation is gone

#### Scenario: Another user's conversation is gone

- **WHEN** a user sends a message with the identifier of a conversation started by another user
- **THEN** the endpoint answers that the conversation is gone

#### Scenario: Concurrent messages are refused

- **WHEN** a message arrives while the previous answer of the same conversation is still streaming
- **THEN** the endpoint answers with a conflict status

### Requirement: The assistant offers skills and loads them on demand
The assistant SHALL offer each available skill by its name and description and SHALL be able to load a skill's instructions by name.

#### Scenario: Skills are discovered

- **WHEN** a conversation starts
- **THEN** every skill that has a name and a description is offered to the assistant with them

#### Scenario: An incomplete skill is not offered

- **WHEN** a skill has no name or no description
- **THEN** it is not offered to the assistant

#### Scenario: Loading a skill returns its instructions

- **WHEN** the assistant loads a skill
- **THEN** it receives the skill's instructions

### Requirement: The assistant's WhatsApp tools return only recent messages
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

### Requirement: The assistant reads and changes the user's data through tools
The assistant SHALL be able to read and act on the user's Microsoft mail, tasks and calendar and the user's WhatsApp chats, and to look up the weather and the location of a named place, each acting on the signed-in user's own accounts.

#### Scenario: A question is answered from the user's data

- **WHEN** the user asks about their mail, tasks, calendar, the weather or their WhatsApp chats
- **THEN** the assistant reads the data through its tools and answers from it

#### Scenario: A task is created on request

- **WHEN** the user asks the assistant to create a task
- **THEN** the assistant creates it in the user's Microsoft To Do through its tool

#### Scenario: A WhatsApp message is sent as plain text

- **WHEN** the assistant sends a WhatsApp message
- **THEN** the message is sent as plain text to the requested chat from the user's own WhatsApp account

## MODIFIED Requirements

### Requirement: The assistant streams its answers
The assistant SHALL stream an answer to each user message as incremental text events within the response, SHALL report the tool calls it performs while answering, SHALL signal the end of an answer, and SHALL answer with an error event when the model or a tool fails instead of leaving the message unanswered. It SHALL stop work when the client abandons the request.

#### Scenario: An answer is streamed

- **WHEN** the user sends a message
- **THEN** the answer arrives as streamed text events followed by an end-of-response event

#### Scenario: Tool use is reported

- **WHEN** the assistant calls a tool while answering
- **THEN** the client is told about the tool call

#### Scenario: A failing answer is reported

- **WHEN** the model or a tool fails while answering
- **THEN** the response carries an error event

#### Scenario: An abandoned request stops the work

- **WHEN** the client aborts the request while an answer is being produced
- **THEN** the assistant stops calling the model for that answer

### Requirement: The assistant opens with a greeting and a context summary
The assistant's first message of a conversation SHALL greet the user according to the time of day of the web application's clock and summarize the context it has gathered — the weather for the user's location, the Microsoft connection and counts, and the WhatsApp connection and the number of unarchived chats — and SHALL follow it with the actions that follow from that context.

#### Scenario: Opening message greets and summarizes

- **WHEN** a conversation starts
- **THEN** the assistant greets the user and summarizes the weather, the Microsoft state and the WhatsApp state

#### Scenario: Actions are offered

- **WHEN** the opening message is complete
- **THEN** the response carries the actions that follow from it

#### Scenario: Microsoft is not connected

- **WHEN** the user has not connected a Microsoft account
- **THEN** the opening message says at once that Microsoft is not connected, without waiting for the Microsoft data, and offers no Microsoft actions

#### Scenario: Microsoft is not ready in time

- **WHEN** the Microsoft data is not ready within a limited startup wait
- **THEN** the opening message reports that the Microsoft services are not connected in time and offers no Microsoft actions

#### Scenario: WhatsApp is not connected

- **WHEN** the user's WhatsApp account is not connected
- **THEN** the opening message says that WhatsApp is not connected and offers no WhatsApp action

#### Scenario: An overview action is offered only when there is something to show

- **WHEN** the user has no mail, no tasks or no unarchived WhatsApp chats to show
- **THEN** the opening message offers no overview action for that area

#### Scenario: Context gathering fails

- **WHEN** gathering the opening context fails
- **THEN** the response carries an error event instead of an opening message and the conversation is discarded

### Requirement: The assistant offers next actions after an answer
After an answer, the assistant SHALL derive the next actions the user can take from the conversation, and SHALL offer none when no action applies.

#### Scenario: Next actions follow the answer

- **WHEN** an answer has finished
- **THEN** the response ends with the applicable action labels

#### Scenario: No applicable action

- **WHEN** no next action follows from the conversation
- **THEN** the assistant offers no actions

## REMOVED Requirements

### Requirement: The chat runs over authenticated HTTP requests
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Conversations live in memory for a limited time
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

### Requirement: The model runs within bounded limits
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
