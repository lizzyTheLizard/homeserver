# Spec Delta

## ADDED Requirements

### Requirement: The editor offers its commands, its command input and its controls
The editor SHALL offer the predefined commands Improve, Reformulate, Summarize and Extend as clickable actions and a custom-command input with a send control. Undo, Redo and New SHALL be separate controls above the text area.

#### Scenario: Proposed action triggers a command

- **WHEN** a user clicks a proposed action
- **THEN** the corresponding predefined command is executed and its result appears in the text area

#### Scenario: Custom command via the input bar

- **WHEN** a user types a custom command in the input bar and sends it
- **THEN** the command is executed and the result appears in the text area

#### Scenario: Undo, Redo and New are separate controls

- **WHEN** a user uses the editor
- **THEN** Undo, Redo and New are offered as controls above the text area, separate from the commands

### Requirement: The template's placeholders are filled with the user's values
The editor SHALL substitute every placeholder declared in the template text with the value the user supplied. A command executed without a value for a declared parameter SHALL fail with an error naming that parameter.

#### Scenario: Missing parameter value rejects the command

- **WHEN** a command is executed while a parameter declared in the template text has no supplied value
- **THEN** the command fails with an error naming the missing parameter

### Requirement: A command carries a custom or a predefined instruction
Every executed command SHALL carry an instruction: a custom command the user typed or one of the predefined commands Improve, Reformulate, Summarize and Extend. If both are given the custom command SHALL win. When it starts a discussion, the editor itself issues the predefined initialization command.

#### Scenario: Custom command takes precedence

- **WHEN** a custom command and a predefined command are both supplied
- **THEN** the custom command is executed

#### Scenario: An unknown predefined command is rejected

- **WHEN** a predefined command outside the supported set is supplied
- **THEN** the command is rejected with an error

### Requirement: A discussion is started from the context
When the editor holds no text and no discussion, it SHALL initialize a discussion once the user leaves a parameter field with a complete context in which at least one parameter is set, sending an initialization command whose draft becomes the text and title.

#### Scenario: Empty editor initializes from the context

- **WHEN** the editor holds no discussion and no text and the user completes the context and leaves the parameter field
- **THEN** an initialization command runs and its draft appears in the editor

#### Scenario: Initialization does not overwrite existing text

- **WHEN** the editor already has text or an existing discussion
- **THEN** no automatic initialization runs

### Requirement: Undo and Redo step through the text versions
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

### Requirement: The editor opens the discussion named by its id
The editor SHALL load the discussion named by the page's discussion id and SHALL report a missing discussion, or one that belongs to another user, instead of opening an empty editor.

#### Scenario: Existing discussion is loaded

- **WHEN** the editor is opened with the id of one of the user's discussions
- **THEN** the editor shows that discussion's template, context and text

#### Scenario: Unknown or foreign discussion is reported

- **WHEN** the editor is opened with an id that does not exist or belongs to another user
- **THEN** the editor reports that the discussion could not be found and shows nothing of it

## MODIFIED Requirements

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

#### Scenario: Parameter inputs follow their type

- **WHEN** the editor shows a template's parameters
- **THEN** a STRING parameter is a single-line input, a TEXT parameter a multi-line input and a SELECT parameter a choice among its listed values

### Requirement: Executing a command replaces the text and saves the discussion
Executing a command SHALL send the composed text or, when a selection is active, that selection, with the command, the rendered context and the chosen profile to the AI, SHALL replace the affected text with the returned text and SHALL save the discussion with the returned title and a record of the command.

#### Scenario: Successful command updates and saves the discussion

- **WHEN** the user executes a command on a discussion
- **THEN** the editor shows the returned text, the discussion is saved with the returned title and the command is recorded

#### Scenario: The rendered context is stored with the discussion

- **WHEN** a command is executed or a discussion is initialized
- **THEN** the rendered context is stored on the discussion and on the command record

#### Scenario: A failing command leaves the text unchanged

- **WHEN** the AI or the command execution fails
- **THEN** the editor keeps the current text and reports the failure

### Requirement: New starts a fresh discussion
The New control SHALL start a fresh discussion from the current context instead of continuing the open one, SHALL leave the previous discussion saved, and SHALL be unavailable until the context is complete and a discussion exists. When the rendered context is blank, the new discussion SHALL be created with an empty text and title without asking the AI.

#### Scenario: New starts a separate discussion

- **WHEN** the user activates New on a saved discussion with a complete context
- **THEN** a new discussion is created from the current context and the editor continues with it, keeping the previous discussion saved

#### Scenario: New with a template that has no context

- **WHEN** the user activates New while the selected template renders to a blank context
- **THEN** a fresh discussion with empty text and title is saved and the AI is not called

#### Scenario: New is disabled without a context

- **WHEN** the context is incomplete
- **THEN** the New control is disabled

## REMOVED Requirements

### Requirement: The editor offers its commands and its command input
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: A template parameter value must be supplied
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: A command is either a custom command or a predefined command
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: A new discussion is initialized once its context is complete
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Undo and redo are client-side and reset with a new discussion
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The editor opens a discussion by id
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
