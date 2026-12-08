# Spec Delta

## ADDED Requirements

### Requirement: The root route shows the start page home
The application's root route SHALL be the start page home, which a signed-in user reaches after signing in.

#### Scenario: Root route shows the start page home

- **WHEN** a signed-in user opens the application's root route
- **THEN** the start page home is shown

### Requirement: The start page home shows the current time and date
The start page home SHALL show the current time with seconds and the current date with weekday, formatted for Austrian German (de-AT), and SHALL update the time every second while the page is open.

#### Scenario: Clock shows time and date

- **WHEN** the start page home renders
- **THEN** the current time and the date are shown

#### Scenario: Clock keeps ticking

- **WHEN** the page stays open
- **THEN** the displayed time advances every second

### Requirement: The start page home opens the assistant chat
The start page home SHALL open a chat conversation with the assistant, sending the user's location as the initial context, and SHALL show the assistant's streamed messages and the actions it offers, so the user can talk to the assistant without leaving the page.

#### Scenario: Chat session opens with the page

- **WHEN** the start page home renders for a signed-in user
- **THEN** a conversation is started and the assistant's messages stream into the chat

#### Scenario: Location is sent with the session

- **WHEN** the conversation starts
- **THEN** the user's last known browser location is sent as the initial context, falling back to a fixed default location when none is known

#### Scenario: Offered actions are shown

- **WHEN** the assistant offers actions
- **THEN** they are shown as selectable controls and send the chosen action

#### Scenario: Leaving the page cancels the request

- **WHEN** the user leaves the start page home while an answer is streaming
- **THEN** the chat request is aborted

### Requirement: An edited text block is sent back to the assistant
The chat SHALL show text the assistant provides for editing as an editable text block. When the user edits it and sends it back, the edited text SHALL be sent to the assistant as the user's message, stating that the text was updated, and shown in the chat.

#### Scenario: Edited text is sent back

- **WHEN** the user edits a text block the assistant provided and sends it
- **THEN** the edited text appears as the user's message and the assistant receives it

### Requirement: A failed or stalled chat request is reported and can be resent
When a chat request fails or is interrupted before its answer is complete, the client SHALL discard the partial answer, SHALL show an error message in the chat, and SHALL return to a usable state so the user can send again. It SHALL show that the answer is slow when it stalls while the assistant is answering.

#### Scenario: A failing request is reported

- **WHEN** the chat request fails or the stream ends before the end of the answer
- **THEN** the partial answer is dropped, an error message is shown and the input is usable again

#### Scenario: A stalled answer is surfaced

- **WHEN** no event arrives for a while although the assistant is answering
- **THEN** the client shows that the answer is slow

### Requirement: A conversation can be restarted
When the conversation no longer exists or could not be started, the client SHALL stop sending to it, SHALL tell the user and SHALL offer to start a new conversation. The user SHALL also be able to restart the conversation at any time.

#### Scenario: Gone conversation offers a restart

- **WHEN** the chat endpoint answers that the conversation is gone
- **THEN** the client tells the user the conversation has ended and offers to start a new one

#### Scenario: Failed start offers a restart

- **WHEN** starting the conversation fails
- **THEN** an error message is shown and the user is told that the conversation has ended and must be restarted

#### Scenario: Restart on demand

- **WHEN** the user activates the restart control
- **THEN** the chat is cleared and a new conversation starts

## REMOVED Requirements

### Requirement: The start page is the application's landing page
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The start page shows the current time and date
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The start page opens the assistant chat
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The chat accepts an edited text block
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The start page offers favorites, Microsoft and WhatsApp
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Start page access requires the start page application
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The input accepts multiple lines
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Enter sends a non-empty message when ready
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The input auto-grows and scrolls internally
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The send button submits the message
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The input is disabled while the assistant is not ready
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Arrow keys navigate the sent-message history
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: A failed chat request is reported and can be resent
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: A discarded conversation can be restarted
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
