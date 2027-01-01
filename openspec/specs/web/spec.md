# web Specification

## Purpose

Defines the web application as a whole: the Next.js application that serves every page, how it authenticates users and grants access to its applications, how users sign in and out, how each application's pages are shown as header links, how data changes and errors are handled, how failing pages are shown, how notable changes and failures are recorded in the event log, how amounts are shown, how it serves an offline fallback, and the shared data tables and chat input.

## Requirements

### Requirement: Only authenticated users are served

Every request SHALL be authenticated before it is served, except for the paths under the authentication path, the health endpoint (a ping path that answers without a session) and the static, PWA and well-known paths. A request without a valid session SHALL be redirected to the identity provider's sign-in when it is a browser navigation and answered with an unauthorized response when it is an AJAX request.

#### Scenario: Unauthenticated browser request is redirected

- **WHEN** a browser requests a page without a valid session
- **THEN** the request is redirected to the identity provider's sign-in

#### Scenario: Unauthenticated AJAX request is refused

- **WHEN** a request carrying the AJAX request header arrives without a valid session
- **THEN** it is answered with an unauthorized response instead of a redirect

#### Scenario: Published paths are reachable

- **WHEN** a path under the authentication path, the health endpoint or a static asset is requested without a session
- **THEN** the request is served

### Requirement: Features are gated by the applications granted to the session

The application SHALL record the applications a user may access in their session at sign-in and SHALL reject a request for a feature the session does not carry. The StartPage and CoEditor applications SHALL be granted to every user, the admin application only to a member of the group `web_admin`, the assistant application only to a member of the group `assistant`, and the cash application only to a user who owns at least one cash project.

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

- **WHEN** a member of the groups `web` and `assistant` signs in
- **THEN** their session carries the assistant application

#### Scenario: No assistant without the group

- **WHEN** a user who is not in the group `assistant` signs in
- **THEN** their session does not carry the assistant application

### Requirement: Each application offers its pages as header links

The header SHALL show the signed-in user's applications that have pages of their own and, for the current application, links to its pages: the assistant application offers Assistant, History, WhatsApp, Microsoft and Skills, CoEditor offers Editor, Settings and History, the admin application offers Dashboard, Metrics, Config and Cash, and a cash project period offers Journal, Accounts, Reports and Closing.

#### Scenario: Assistant links

- **WHEN** a user is in the assistant application
- **THEN** the header links to Assistant, History, WhatsApp, Microsoft and Skills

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

### Requirement: Failures carry a status the caller can act on

A failing operation SHALL be reported as an error carrying a status and a message the caller may display: bad request for invalid input, unauthorized for a missing session or application, not found for a missing record and internal error for an unexpected failure.

#### Scenario: Invalid input is a bad request

- **WHEN** an operation rejects invalid input
- **THEN** the error carries the bad-request status and the validation message

#### Scenario: A missing record is not found

- **WHEN** an operation targets a record that does not exist
- **THEN** the error carries the not-found status

#### Scenario: An unexpected failure is an internal error

- **WHEN** an operation fails unexpectedly
- **THEN** the error carries the internal-error status

### Requirement: A failing, forbidden or unknown page shows an error page

A page that fails to render, is forbidden or does not exist SHALL show an error page with the error's name and message and links back to the main page and to the last page. The not-found page SHALL read "404 Not Found" and the forbidden page "403 Forbidden".

#### Scenario: An unknown page shows 404

- **WHEN** a user opens a page that does not exist
- **THEN** the page "404 Not Found" is shown with links back to the main page and the last page

#### Scenario: A forbidden page shows 403

- **WHEN** a user opens a page they have no permission for
- **THEN** the page "403 Forbidden" is shown with a permission message and links back to the main page and the last page

#### Scenario: A failing page shows its error

- **WHEN** rendering a page fails unexpectedly
- **THEN** an error page shows the error's name and message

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

### Requirement: Users sign in and out through the identity provider

The application SHALL sign users in through the identity provider's OIDC authorization-code flow with PKCE, SHALL require an e-mail claim, SHALL keep the session in a signed cookie that expires after one week, and SHALL return the browser to the originally requested address after sign-in. The identity provider is VoidAuth; the Microsoft account is used only for mail, tasks and files.

#### Scenario: The requested address is restored after sign-in

- **WHEN** a user reaches a page while unauthenticated and signs in
- **THEN** the browser returns to that page

#### Scenario: A failed sign-in shows an error page

- **WHEN** the sign-in callback fails or the identity token carries no e-mail
- **THEN** the browser is sent to the authentication error page and no session is created

#### Scenario: A session expires after a week

- **WHEN** a session is older than one week
- **THEN** the user must sign in again

#### Scenario: Signing out ends the session

- **WHEN** the user signs out and confirms at the identity provider
- **THEN** the application session and the identity provider session are ended and the browser shows a logged-out page offering to sign in again

#### Scenario: Another account can sign in after signing out

- **WHEN** a user signs in again after signing out
- **THEN** the identity provider asks for credentials

#### Scenario: Data stays with the e-mail address

- **WHEN** a user signs in with the same e-mail address that owned data before the change of identity provider
- **THEN** they see that data

### Requirement: Amounts are shown in the configured locale and currency

Monetary amounts SHALL be formatted with the configured locale and currency (default de-CH and CHF), and negative amounts SHALL be marked visually.

#### Scenario: Amount formatting

- **WHEN** a page shows a monetary amount
- **THEN** it is formatted with the configured locale and currency and negative values are styled as negative

### Requirement: The web application serves an offline fallback and keeps the server awake

The application SHALL register a service worker that serves a cached response first when one exists, and otherwise the offline page when a page request fails or does not answer in time. While the app is visible it SHALL regularly ping the health endpoint so the server stays awake.

#### Scenario: Offline fallback

- **WHEN** a page request fails or times out and no cached response exists
- **THEN** the offline page is shown

#### Scenario: Keep-alive ping

- **WHEN** the app is visible in the browser
- **THEN** the health endpoint is pinged regularly and the pings stop while the app is hidden

### Requirement: Data tables can be searched and sorted

Every shared data table SHALL offer a search field that keeps the rows where at least one column matches the trimmed search text, and SHALL sort by a column when its header is activated: first ascending, then descending, then not sorted by that column. Sorting by several columns SHALL apply the most recently chosen column last. Columns can opt out of sorting, and a boolean column never matches a search.

#### Scenario: Search keeps matching rows

- **WHEN** the user types search text into the table's search field
- **THEN** only rows where at least one column matches the text remain, and an empty or blank text shows all rows

#### Scenario: Plain text columns match anywhere, case-insensitively

- **WHEN** the search text occurs anywhere in a plain text column, regardless of case
- **THEN** that row matches

#### Scenario: A boolean column never matches

- **WHEN** the user types search text and a row matches only through a boolean column
- **THEN** that row does not remain

#### Scenario: Header click cycles the sort direction

- **WHEN** the user activates the header of a sortable column repeatedly
- **THEN** the rows are sorted ascending, then descending, then the sorting by that column is removed

#### Scenario: Columns can be sorted together

- **WHEN** the user sorts by a second column while another sort is active
- **THEN** the rows are ordered by both columns, the most recently chosen column taking precedence

#### Scenario: A column without sorting ignores header clicks

- **WHEN** a column is defined as not sortable and its header is activated
- **THEN** the row order does not change

### Requirement: The chat input accepts multiple lines

The shared chat input, used by the start page chat and the CoEditor custom-command input, SHALL accept and display multiple lines of text so users can compose multi-line messages such as pasted code or multi-paragraph text.

#### Scenario: Pasting multi-line text

- **WHEN** the user pastes text containing line breaks into the chat input
- **THEN** the input accepts it and displays all lines

### Requirement: Enter sends a non-empty message when ready

Pressing Enter in the chat input SHALL send the composed message when the input is non-empty after trimming and the chat is ready (the assistant or the CoEditor command handler can accept a message), and SHALL NOT send otherwise. Pressing Enter with the Ctrl, Cmd or Shift modifier SHALL insert a line break instead.

#### Scenario: Enter sends a non-empty message

- **WHEN** the user presses Enter with non-empty input while the chat is ready
- **THEN** the message is sent and the input is cleared

#### Scenario: Enter does not send empty or whitespace-only input

- **WHEN** the user presses Enter with empty or whitespace-only input
- **THEN** no message is sent

#### Scenario: Enter does not send while the chat is not ready

- **WHEN** the user presses Enter while the chat is not ready
- **THEN** no message is sent

#### Scenario: Modifier+Enter inserts a line break

- **WHEN** the user presses Ctrl+Enter, Cmd+Enter or Shift+Enter while composing a message
- **THEN** a line break is inserted at the caret and the message is not sent

### Requirement: The chat input grows with its content and then scrolls

The chat input SHALL grow to fit its content up to a maximum height, then scroll internally and keep the caret in view.

#### Scenario: Input grows with content

- **WHEN** the composed content exceeds the input's initial height
- **THEN** the input grows to fit the content up to the maximum height

#### Scenario: Input scrolls beyond maximum height

- **WHEN** the composed content exceeds the maximum height
- **THEN** the input stops growing, scrolls internally and keeps the caret visible

### Requirement: The send button submits the message

The send button SHALL submit the composed message and SHALL be disabled while the input is empty or whitespace-only or the chat is not ready. The whole input SHALL be disabled while the chat is not ready.

#### Scenario: Send button submits the message

- **WHEN** the user clicks the send button with non-empty input
- **THEN** the composed message is sent

#### Scenario: Send button disabled for empty input

- **WHEN** the input is empty or whitespace-only
- **THEN** the send button is disabled

#### Scenario: Input disabled while not ready

- **WHEN** the chat is not ready
- **THEN** the chat input is disabled

### Requirement: Arrow keys navigate the sent-message history

In the chat input, Arrow Up SHALL recall the previously sent messages, most recent first, when the caret is at the start of the input, and Arrow Down SHALL walk forward again when the caret is at the end. Once history navigation has begun, further presses SHALL keep navigating regardless of the caret, and leaving the history SHALL restore the text that was being composed.

#### Scenario: Arrow Up recalls the previous message

- **WHEN** the user presses Arrow Up with the caret at the start of the input and sent messages exist in history
- **THEN** the input shows the most recent sent message

#### Scenario: Arrow Down moves forward through history

- **WHEN** the user presses Arrow Down with the caret at the end of the input after navigating back in the sent-message history
- **THEN** the input shows the next (more recent) sent message

#### Scenario: Leaving the history restores the draft

- **WHEN** the user walks forward past the most recent recalled message
- **THEN** the text that was being composed before navigating returns

#### Scenario: Arrow keys move the caret within the text

- **WHEN** the user presses Arrow Up or Arrow Down outside history navigation and the caret is not at the corresponding start or end of the input
- **THEN** the caret moves within the multi-line text and no history navigation occurs

### Requirement: Only members of the group web may sign in

The application SHALL create a session only for a user who is a member of the group `web`; the group is granted manually by an administrator in the identity provider.

#### Scenario: A member of the group signs in

- **WHEN** a user in the group `web` completes the sign-in
- **THEN** a session is created and the requested page is served

#### Scenario: A user without the group is refused

- **WHEN** a registered user who is not in the group `web` completes the sign-in, or tries to
- **THEN** no session is created and the browser shows that access is not allowed

#### Scenario: Removing the group takes effect at the next sign-in

- **WHEN** an administrator removes a user from the group `web` while their session is valid
- **THEN** the user must sign in again after the session ends and is then refused

### Requirement: A sign-in without an e-mail address is refused as not allowed

The application SHALL NOT create a session for an account without an e-mail address and SHALL show that access is not allowed, not that authentication failed.

#### Scenario: An account without an e-mail address signs in

- **WHEN** a user whose account has no e-mail address completes the sign-in
- **THEN** no session is created and the browser shows "Access Not Allowed"

### Requirement: The header offers a user menu

For a signed-in user the header SHALL offer, on every page and screen size, a menu showing the user's name and an account symbol. Its dropdown SHALL offer "Settings", which opens the account management of the identity provider, and "Logout", which signs the user out.

#### Scenario: The menu opens

- **WHEN** a signed-in user activates the menu
- **THEN** a dropdown offers "Settings" and "Logout"

#### Scenario: The menu closes

- **WHEN** the menu is open and the user activates it again, presses Escape, selects elsewhere or navigates to another page
- **THEN** the dropdown is closed

#### Scenario: Settings opens the account management

- **WHEN** the user chooses "Settings"
- **THEN** the browser opens the identity provider's account page

#### Scenario: Error pages offer the menu

- **WHEN** a signed-in user sees a not-found, forbidden or failing page
- **THEN** the header shows the menu

#### Scenario: No menu after signing out

- **WHEN** the logged-out page is shown
- **THEN** the header shows no menu

### Requirement: A refused or failed sign-in offers the user menu

The pages for a refused or failed sign-in SHALL offer the same user menu although no session exists. It SHALL show the name of the refused account, or "Account" when the account is not known. Knowing that name SHALL NOT grant any access.

#### Scenario: A refused account can sign out

- **WHEN** the browser shows "Access Not Allowed"
- **THEN** the menu shows the refused account's name and offers "Settings" and "Logout"

#### Scenario: A failed sign-in can sign out

- **WHEN** the browser shows "Authentication Failed"
- **THEN** the menu shows "Account" and offers "Settings" and "Logout"

#### Scenario: A refused account stays refused

- **WHEN** a refused account requests a page other than the sign-in pages
- **THEN** it is treated as unauthenticated
