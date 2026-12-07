## MODIFIED Requirements

### Requirement: The start page is the application's landing page

The application's root route SHALL be the start page, which a signed-in user reaches after signing in, and the start page navigation SHALL offer one entry per application the session carries.

#### Scenario: Root route shows the start page
- **WHEN** a signed-in user opens the application's root route
- **THEN** the start page is shown

#### Scenario: Navigation offers the granted applications
- **WHEN** the user opens the start page navigation
- **THEN** one entry is offered per application the session carries and none for other applications

### Requirement: The start page shows the current time and date

The start page SHALL show the current time with seconds and the current date with weekday, formatted for Austrian German (de-AT), and SHALL update the time every second while the page is open.

#### Scenario: Clock shows time and date
- **WHEN** the start page renders
- **THEN** the current time and the date are shown

#### Scenario: Clock keeps ticking
- **WHEN** the page stays open
- **THEN** the displayed time advances every second

### Requirement: The start page opens the assistant chat

The start page SHALL open a chat conversation through the web application's own chat endpoint over HTTP, sending the user's location as the initial context, and SHALL show the assistant's streamed messages and the actions it offers, so the user can talk to the assistant without leaving the page.

#### Scenario: Chat session opens with the page
- **WHEN** the start page renders for a signed-in user
- **THEN** a conversation is started and the assistant's messages stream into the chat

#### Scenario: Location is sent with the session
- **WHEN** the conversation starts
- **THEN** the user's last known browser location is sent as the initial context, falling back to a fixed default location when none is known

#### Scenario: Offered actions are shown
- **WHEN** the assistant offers actions
- **THEN** they are shown as selectable controls and send the chosen action

### Requirement: The send button submits the message

The send button SHALL submit the composed message and SHALL be disabled while the input is empty or whitespace-only or the assistant is not ready. The whole input SHALL be disabled while the assistant is not ready.

#### Scenario: Send button submits the message
- **WHEN** the user clicks the send button with non-empty input
- **THEN** the composed message is sent

#### Scenario: Send button disabled for empty input
- **WHEN** the input is empty or whitespace-only
- **THEN** the send button is disabled

#### Scenario: Input disabled while not ready
- **WHEN** the assistant is not ready
- **THEN** the chat input is disabled

### Requirement: A failed chat request is reported and can be resent

When a chat request fails or is interrupted before its answer is complete, the client SHALL discard the partial answer, SHALL show an error message in the chat, and SHALL return to a usable state so the user can send again. It SHALL show that the answer is slow when no event arrives for 15 seconds while the assistant is answering.

#### Scenario: A failing request is reported
- **WHEN** the chat request fails or the stream ends before the end of the answer
- **THEN** the partial answer is dropped, an error message is shown and the input is usable again

#### Scenario: A stalled answer is surfaced
- **WHEN** no event arrives for 15 seconds while the assistant is answering
- **THEN** the client shows that the answer is slow

#### Scenario: Leaving the page cancels the request
- **WHEN** the user leaves the start page while an answer is streaming
- **THEN** the chat request is aborted

### Requirement: A discarded conversation can be restarted

When the conversation no longer exists or could not be started, the client SHALL stop sending to it, SHALL tell the user and SHALL offer to start a new conversation. The user SHALL also be able to restart the conversation at any time.

#### Scenario: Gone conversation offers a restart
- **WHEN** the chat endpoint answers that the conversation is gone
- **THEN** the client tells the user the conversation has ended and offers to start a new one

#### Scenario: Failed start offers a restart
- **WHEN** starting the conversation fails
- **THEN** an error message is shown and the user is told to restart the session

#### Scenario: Restart on demand
- **WHEN** the user activates the restart control
- **THEN** the chat is cleared and a new conversation starts

## REMOVED Requirements

### Requirement: The input is disabled while the assistant is not ready
**Reason**: Near-duplicate of the send-button behaviour, merged into it.
**Migration**: Covered by "The send button submits the message".
