# web/assistant/chat Specification

## Purpose

Defines the chat of the assistant application: stored conversations with one address each, streamed answers, the tools that read and change the user's data, the approval of changes and how the chat is shown.

## Requirements

### Requirement: Opening the chat without an identifier creates a new chat

Opening the chat page without a chat identifier SHALL create a new, empty stored chat for the signed-in user and SHALL take the browser to that chat's address.

#### Scenario: A new chat is created

- **WHEN** a user opens the chat page without a chat identifier
- **THEN** a new chat is stored and the browser shows its address with an empty conversation

### Requirement: A stored chat can be reopened and continued

Opening the address of a chat SHALL show its stored messages, including past tool calls and their outcome, and SHALL let the user continue the conversation with that history as context.

#### Scenario: A chat is reopened

- **WHEN** a user opens the address of an earlier chat, also after a restart of the web application
- **THEN** its messages are shown and the user can send a further message

#### Scenario: A pending approval survives reloading

- **WHEN** a user reopens a chat that waits for an approval
- **THEN** the approval is still offered

### Requirement: A chat is only accessible to its owner

A chat SHALL be read and continued only by the user who created it. An unknown identifier and a chat of another user SHALL be answered as not found.

#### Scenario: Another user's chat

- **WHEN** a user opens or sends a message to a chat created by another user
- **THEN** it is answered as not found and nothing changes

#### Scenario: An unknown chat

- **WHEN** a user opens the address of a chat that does not exist
- **THEN** the not-found page is shown

### Requirement: Messages are stored without user action

The application SHALL store each user message when it is received and the answer, including its tool calls, when it ends. It SHALL finish and store an answer even if the user leaves the page.

#### Scenario: A conversation is stored

- **WHEN** an answer has ended
- **THEN** reopening the chat shows the message and the answer

#### Scenario: The user leaves while an answer is produced

- **WHEN** the user closes the page during an answer and reopens the chat after it ended
- **THEN** the complete answer is shown

#### Scenario: A failing answer

- **WHEN** the model fails while answering
- **THEN** an error is shown, the user's message stays in the chat and the user can send again

### Requirement: Answers stream as plain text

The chat SHALL show an answer incrementally while it is produced, SHALL show that it is working, and SHALL show message text as plain text with its line breaks, without rendering Markdown.

#### Scenario: An answer is streamed

- **WHEN** the user sends a message
- **THEN** the message appears at once and the answer grows while it is produced

#### Scenario: Markup is not rendered

- **WHEN** a message contains Markdown or HTML markup
- **THEN** it is shown as written

### Requirement: The assistant writes answers without Markdown

The assistant SHALL write its answers as plain text without Markdown markup: no emphasis markers, headings, tables, code blocks or link syntax. It SHALL structure longer answers only with line breaks and simple dashes before list items, also when tool results or earlier messages of the chat contain Markdown.

#### Scenario: A structured answer

- **WHEN** the user asks for something with several items, such as a weather forecast for a day
- **THEN** each item is on its own line, at most preceded by a simple dash, without emphasis or heading markers

#### Scenario: Markdown earlier in the chat

- **WHEN** the user sends a message in a chat whose earlier answers contain Markdown
- **THEN** the new answer contains none

### Requirement: Only one answer of a chat is produced at a time

A request for a chat whose answer is still being produced SHALL be refused.

#### Scenario: A second request while answering

- **WHEN** a message arrives for a chat while its previous answer is still being produced
- **THEN** it is refused and the running answer is unaffected

### Requirement: The chat reads and changes the user's data through tools

The chat SHALL be able to read and act on the signed-in user's own Microsoft mail, tasks and calendar and WhatsApp chats, and to look up the weather and the location of a named place. It SHALL know the current date and time and the user's location. It SHALL show each tool call and whether it succeeded or failed.

#### Scenario: A question is answered from the user's data

- **WHEN** the user asks about their mail, tasks, calendar, WhatsApp chats or the weather
- **THEN** the data is read through a tool, the tool call is shown and the answer is based on it

#### Scenario: A tool fails

- **WHEN** a tool cannot be run, for example because the account is not connected
- **THEN** the tool call is shown as failed and the answer can say why

#### Scenario: No location is known

- **WHEN** the browser has not provided a location
- **THEN** a fixed default location is used

### Requirement: The WhatsApp tools return only recent messages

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

### Requirement: Changes need the user's approval

Sending, creating, changing, completing or archiving anything through a tool SHALL happen only after the user approved that call. The approval request SHALL show what will be done with which values. Tools that only read SHALL run without approval.

#### Scenario: A change waits for approval

- **WHEN** the assistant wants to send a WhatsApp message
- **THEN** the chat shows the recipient chat and the text with the choices to approve or deny, and nothing is sent yet

#### Scenario: Approved

- **WHEN** the user approves
- **THEN** the call is executed with exactly the shown values and the answer continues

#### Scenario: Denied

- **WHEN** the user denies
- **THEN** nothing is executed and the answer continues with that knowledge

#### Scenario: Reading needs no approval

- **WHEN** the assistant reads the inbox
- **THEN** it does so without asking

### Requirement: An approval only decides about the proposed call

The application SHALL accept from the browser only the decision about a pending call of that chat. It SHALL execute the call as it was proposed and SHALL execute it at most once.

#### Scenario: Altered values are ignored

- **WHEN** an approval arrives with values that differ from the proposed ones
- **THEN** the proposed values are used

#### Scenario: A repeated or unknown approval

- **WHEN** an approval arrives for a call that is not pending
- **THEN** it is refused and nothing is executed

### Requirement: The chat input sends multi-line messages

The input SHALL accept multiple lines. Enter SHALL send a message that is non-empty after trimming; Enter with Shift, Ctrl or Cmd SHALL insert a line break; a send button SHALL do the same as Enter. Nothing SHALL be sent while an answer is produced. A message sent while an approval is pending SHALL deny every call waiting in that answer and SHALL then be answered.

#### Scenario: Sending

- **WHEN** the user presses Enter or the send button with non-empty input
- **THEN** the message is sent and the input is cleared

#### Scenario: Not ready

- **WHEN** an answer is being produced
- **THEN** sending is disabled

#### Scenario: A message instead of a decision

- **WHEN** the user sends a message while an approval is pending
- **THEN** the pending calls are shown as denied, nothing is executed and the message is answered

### Requirement: An empty chat says that the assistant is ready

A chat without messages SHALL show a short text stating that the assistant is ready. The text SHALL disappear once the chat has a message.

#### Scenario: The first message

- **WHEN** the user sends the first message of a chat
- **THEN** the text is gone and the message is shown

### Requirement: The chat works on desktop and mobile

On desktop and mobile screens the chat SHALL keep the input reachable at the bottom, SHALL scroll the messages, SHALL follow new content and SHALL NOT scroll horizontally.

#### Scenario: A long conversation on a phone

- **WHEN** a long chat is open on a narrow screen
- **THEN** the newest message and the input are visible and older messages can be scrolled to

#### Scenario: Long unbroken content

- **WHEN** a message or approval contains a very long word or address
- **THEN** it wraps within the screen width

### Requirement: The history lists the user's chats

The history page SHALL list the signed-in user's chats that contain at least one message of the user and had activity within the last 30 days, each with a title taken from the first such message and the time of its last activity, ordered with the latest activity first.

#### Scenario: Chats are listed newest first

- **WHEN** a user with several chats opens the history
- **THEN** each is shown with its title and last activity, the latest first

#### Scenario: Only the user's own chats are listed

- **WHEN** other users have chats
- **THEN** the history does not list them

#### Scenario: A chat without a message is left out

- **WHEN** a chat was opened but no message was sent
- **THEN** the history does not list it

#### Scenario: No chats

- **WHEN** a user without any listed chat opens the history
- **THEN** it says that there is no data

### Requirement: A history entry opens its chat

Selecting a history entry SHALL open that chat at its address, on desktop and mobile screens.

#### Scenario: An entry is selected

- **WHEN** the user selects a chat in the history
- **THEN** the chat is shown with its messages and can be continued

### Requirement: Older chats are hidden from the history but kept

A chat in which no message or answer was stored for 30 days SHALL NOT be listed in the history. It SHALL NOT be deleted and SHALL still open and continue at its address.

#### Scenario: An old chat is not listed

- **WHEN** a user opens the history and a chat's last activity is more than 30 days ago
- **THEN** that chat is not listed

#### Scenario: An old chat is opened by its address

- **WHEN** a user opens the address of such a chat
- **THEN** its messages are shown and it can be continued

#### Scenario: A continued old chat is listed again

- **WHEN** a message is stored in such a chat
- **THEN** the history lists it again

### Requirement: The chat knows the available skills

Each time the chat answers, it SHALL be given the name and description of every system skill and of every skill the signed-in user has at that moment, and no skill of another user.

#### Scenario: A new skill in an existing chat

- **WHEN** a user creates a skill and then sends a message in an earlier chat
- **THEN** the new skill is available for that answer

#### Scenario: A changed or deleted skill

- **WHEN** a user changes or deletes a skill and then sends a message
- **THEN** the answer sees the changed description, or no longer sees the skill

#### Scenario: A system skill added later with the name of a user skill

- **WHEN** a user skill has the same name as a system skill
- **THEN** only the system skill is offered

### Requirement: The chat loads a skill on demand

The chat SHALL be able to load the instructions of an available skill by its name, without approval, and SHALL show this as a tool call. A skill SHALL NOT grant anything: changes made while following it still need the user's approval.

#### Scenario: A matching request

- **WHEN** a request matches a skill's description
- **THEN** the assistant loads the skill and answers following its instructions

#### Scenario: An unknown skill

- **WHEN** the assistant loads a name that is not available to the user
- **THEN** the tool call fails and no content is returned

#### Scenario: A chat that used a deleted skill

- **WHEN** a user reopens or continues a chat in which a since deleted skill was loaded
- **THEN** the chat is shown and can be continued
