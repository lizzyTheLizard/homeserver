# Spec Delta

## MODIFIED Requirements

### Requirement: Features are gated by the applications granted to the session

The application SHALL record the applications a user may access in their session at sign-in and SHALL reject a request for a feature the session does not carry. The StartPage and CoEditor applications SHALL be granted to every user, the admin application only to a member of the group `web_admin`, the assistant application only to a member of the group `web_assistant`, and the cash application only to a user who owns at least one cash project.

#### Scenario: Granted feature is served

- **WHEN** a session carries the application for the requested feature
- **THEN** the request is served

#### Scenario: Ungranted feature is refused

- **WHEN** a session does not carry the application for the requested feature
- **THEN** the request is refused

#### Scenario: Every user gets the StartPage and CoEditor

- **WHEN** any user signs in
- **THEN** their session carries the StartPage and CoEditor applications

#### Scenario: Admin follows the group

- **WHEN** a member of the groups `web` and `web_admin` signs in
- **THEN** their session carries the admin application

#### Scenario: No admin without the group

- **WHEN** a user who is not in the group `web_admin` signs in
- **THEN** their session does not carry the admin application, whatever their e-mail address

#### Scenario: Cash follows project ownership

- **WHEN** a user who owns no cash project signs in
- **THEN** their session does not carry the cash application

#### Scenario: The grant set is fixed for the session

- **WHEN** a user's applications change while their session is still valid
- **THEN** the change takes effect only after they sign in again

#### Scenario: Ungranted applications are not offered

- **WHEN** the navigation renders
- **THEN** only the applications the session carries are shown

#### Scenario: Assistant follows the group

- **WHEN** a member of the groups `web` and `web_assistant` signs in
- **THEN** their session carries the assistant application

#### Scenario: No assistant without the group

- **WHEN** a user who is not in the group `web_assistant` signs in
- **THEN** their session does not carry the assistant application

### Requirement: Each application offers its pages as header links

The header SHALL show the signed-in user's applications that have pages of their own and, for the current application, links to its pages: the assistant application offers Assistant, WhatsApp and Microsoft, CoEditor offers Editor, Settings and History, the admin application offers Dashboard, Metrics, Config and Cash, and a cash project period offers Journal, Accounts, Reports and Closing.

#### Scenario: Assistant links

- **WHEN** a user is in the assistant application
- **THEN** the header links to Assistant, WhatsApp and Microsoft

#### Scenario: StartPage links

- **WHEN** the navigation renders
- **THEN** it offers no StartPage entry and no Favorites link, as the start page has no pages of its own

#### Scenario: CoEditor links

- **WHEN** a user is in CoEditor
- **THEN** the header links to Editor, Settings and History

#### Scenario: Cash links need a project period

- **WHEN** a user is on a cash page of a project and period
- **THEN** the header links to Journal, Accounts, Reports and Closing, and no page links are shown outside a project period

### Requirement: Data changes go through server actions

Mutating an entity SHALL go through the page's server action, except for chat messages, which are stored by the chat endpoint. The action SHALL authenticate the user against the application it belongs to, validate the input and answer with success, including the changed entity where there is one, or with an error the caller can display.

#### Scenario: A valid change succeeds

- **WHEN** a user submits a valid change
- **THEN** the server action applies it and answers with success

#### Scenario: An invalid change is reported

- **WHEN** a user submits a change that fails validation
- **THEN** the server action answers with an error describing the invalid input and applies nothing

#### Scenario: An unauthenticated change is refused

- **WHEN** a change is submitted without a valid session
- **THEN** the server action answers with an unauthorized error and applies nothing

### Requirement: Notable changes and failures are recorded in the event log

The application SHALL record notable changes and failures as events carrying a time, a level (INFO, WARN or ERROR) and a message, and SHALL make the recorded events available to the admin application. Creating, changing or deleting a record, signing in and signing out SHALL be recorded as INFO events naming the record or user; storing the messages of a chat is not recorded.

#### Scenario: A change is recorded

- **WHEN** a feature creates, changes or deletes a record
- **THEN** an informational event naming the affected record is recorded

#### Scenario: Sign-in and sign-out are recorded

- **WHEN** a user signs in or signs out
- **THEN** an informational event naming the user is recorded

#### Scenario: An expected action failure is recorded as a warning

- **WHEN** a server action fails with an expected error such as invalid input, a missing record or missing access
- **THEN** a warning event describing the failure is recorded

#### Scenario: An unexpected action failure is recorded as an error

- **WHEN** a server action fails unexpectedly
- **THEN** an error event describing the failure is recorded

#### Scenario: A failed page render is recorded

- **WHEN** rendering a page fails unexpectedly, or the framework raises a not-found or access error
- **THEN** an event at error level (unexpected) or warning level (not found or access) describing the failure is recorded

### Requirement: The chat input accepts multiple lines

The shared chat input, used by the start page chat and the CoEditor custom-command input, SHALL accept and display multiple lines of text so users can compose multi-line messages such as pasted code or multi-paragraph text.

#### Scenario: Pasting multi-line text

- **WHEN** the user pastes text containing line breaks into the chat input
- **THEN** the input accepts it and displays all lines
