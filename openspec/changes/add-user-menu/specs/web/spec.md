# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Features are gated by the applications granted to the session

The application SHALL record the applications a user may access in their session at sign-in and SHALL reject a request for a feature the session does not carry. The StartPage and CoEditor applications SHALL be granted to every user, the admin application only to a member of the group `web_admin`, and the cash application only to a user who owns at least one cash project.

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
