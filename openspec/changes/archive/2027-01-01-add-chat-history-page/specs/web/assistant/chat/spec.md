# Spec Delta

## ADDED Requirements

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
