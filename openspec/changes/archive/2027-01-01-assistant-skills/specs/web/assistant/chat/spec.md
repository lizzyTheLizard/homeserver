# Spec Delta

## ADDED Requirements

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
