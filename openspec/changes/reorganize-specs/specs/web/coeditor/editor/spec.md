## MODIFIED Requirements

### Requirement: The editor offers its commands and its command input

The editor SHALL offer the predefined commands Improve, Reformulate, Summarize and Extend as clickable actions and a custom-command input with a send control. Undo, Redo and New SHALL be separate controls above the text area with a visible difference between their enabled and disabled states, and SHALL NOT be assistant actions.

#### Scenario: Proposed action triggers a command
- **WHEN** a user clicks a proposed action
- **THEN** the corresponding predefined command is executed and its result appears in the text area

#### Scenario: Custom command via the input bar
- **WHEN** a user types a custom command in the input bar and sends it
- **THEN** the command is executed and the result appears in the text area

#### Scenario: Undo/Redo/New as icon controls
- **WHEN** a user uses the editor
- **THEN** Undo, Redo and New are offered as controls of their own and not among the assistant's proposed actions

### Requirement: The editor requires a complete context and some text before running commands

The editor SHALL let the user choose a language, one of that language's templates and values for the template's parameters. It SHALL disable the text area and the custom-command input while a declared parameter has a missing or blank value, and SHALL disable the predefined command actions while that is the case or while the text is empty.

#### Scenario: Command controls disabled for an incomplete context
- **WHEN** the selected template declares a parameter whose value is missing or blank
- **THEN** the text area, the command input and the predefined actions are disabled

#### Scenario: Command controls disabled for empty text
- **WHEN** the editor's text is empty
- **THEN** the predefined command actions are disabled

#### Scenario: Command controls enabled for a complete context
- **WHEN** every parameter of the selected template has a non-blank value and the text is not empty
- **THEN** the text area, the command input and the predefined actions are enabled

#### Scenario: Changing the template resets the parameter values
- **WHEN** the user selects a different template
- **THEN** the parameter values are cleared and the context is re-evaluated

### Requirement: A new discussion is initialized once its context is complete

When the editor holds no text and no discussion, the editor SHALL initialize a discussion once the user leaves a parameter field with a complete context in which at least one parameter is set, sending an initialization command whose draft becomes the editor's text and title.

#### Scenario: Empty editor initializes from the context
- **WHEN** the editor holds no discussion and no text and the user completes the context and leaves the parameter field
- **THEN** an initialization command runs and its draft appears in the editor

#### Scenario: Initialization does not overwrite existing text
- **WHEN** the editor already has text or an existing discussion
- **THEN** no automatic initialization runs

### Requirement: Undo and redo are client-side and reset with a new discussion

Undo and Redo SHALL step through the text versions the editor records when the text area loses focus after an edit and when a command replaces the text, SHALL be available only while a respective version exists, and SHALL be reset when the user starts a new discussion.

#### Scenario: Undo steps back through text versions
- **WHEN** the user activates Undo after the text has changed
- **THEN** the editor shows the previous text version

#### Scenario: Undo and redo disable at the ends of the history
- **WHEN** there is no earlier version to undo or no later version to redo
- **THEN** the corresponding control is disabled

#### Scenario: New discards the undo history
- **WHEN** the user starts a new discussion
- **THEN** Undo and Redo are no longer available

## ADDED Requirements

### Requirement: A new discussion with a blank context starts empty

When a new discussion is started with the initialization command and the rendered context is blank, the editor SHALL create the discussion with an empty text and an empty title without asking the AI.

#### Scenario: New with a template that has no context
- **WHEN** the user activates New while the selected template renders to a blank context
- **THEN** a fresh discussion with empty text and title is saved and the AI is not called
