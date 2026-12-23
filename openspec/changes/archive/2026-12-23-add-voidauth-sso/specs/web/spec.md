# Spec Delta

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

- **WHEN** the user signs out
- **THEN** the session is cleared and the browser shows a logged-out page offering to sign in again

#### Scenario: Data stays with the e-mail address

- **WHEN** a user signs in with the same e-mail address that owned data before the change of identity provider
- **THEN** they see that data

## ADDED Requirements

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
