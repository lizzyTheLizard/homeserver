## MODIFIED Requirements

### Requirement: The web application requires an authenticated session

Every request SHALL be authenticated before it is served, except for the sign-in and sign-out routes under the authentication path, the health endpoint and the static, PWA and well-known paths. A request without a valid session SHALL be redirected to the identity provider's sign-in when it is a browser navigation and answered with an unauthorized response when it is an AJAX request.

#### Scenario: Unauthenticated browser request is redirected
- **WHEN** a browser requests a page without a valid session
- **THEN** the request is redirected to the identity provider's sign-in

#### Scenario: Unauthenticated AJAX request is refused
- **WHEN** a request carrying the AJAX request header arrives without a valid session
- **THEN** it is answered with an unauthorized response instead of a redirect

#### Scenario: Published paths are reachable
- **WHEN** the sign-in callback, sign-out, logged-out page, health endpoint or a static asset is requested without a session
- **THEN** the request is served

#### Scenario: The requested address is restored after sign-in
- **WHEN** a user reaches a page while unauthenticated and signs in
- **THEN** the browser returns to that page

#### Scenario: Published paths are not logged
- **WHEN** the health endpoint, a static asset, a PWA file or a well-known path is served
- **THEN** the request is passed on without being logged

#### Scenario: Signing out ends the session
- **WHEN** the user signs out
- **THEN** the session is cleared, an informational event is recorded and the browser shows a logged-out page offering to sign in again

### Requirement: Errors are reported with a status the caller can act on

A failing operation SHALL be reported as an error carrying a status and a message the caller may display: bad request for invalid input, unauthorized for a missing session or application, not found for a missing record and internal error for a database failure. An expected failure SHALL be logged as a warning without its stack; an unexpected failure SHALL be logged as an error with its stack.

#### Scenario: Invalid input is a bad request
- **WHEN** an operation rejects invalid input
- **THEN** the error carries the bad-request status and the validation message

#### Scenario: A missing record is not found
- **WHEN** an operation targets a record that does not exist
- **THEN** the error carries the not-found status

#### Scenario: An expected failure is logged without a stack
- **WHEN** an operation fails with an expected error such as invalid input
- **THEN** the failure is logged as a warning without its stack

#### Scenario: An unexpected failure is logged
- **WHEN** an operation fails unexpectedly
- **THEN** the failure is logged as an error together with its stack

### Requirement: Notable changes are recorded in the event log

The application SHALL record notable changes and failures as events carrying a time, a level (INFO, WARN or ERROR) and a message, and SHALL expose the events of the last 24 hours to the admin application.

#### Scenario: A change is recorded
- **WHEN** a feature creates, changes or deletes a record
- **THEN** an informational event naming the affected record is recorded

#### Scenario: A failed action is recorded
- **WHEN** a server action fails with an expected error or an unexpected one
- **THEN** an event at warning or error level describing the failure is recorded

#### Scenario: A failed page render is recorded
- **WHEN** rendering a page fails unexpectedly or with a not-found or access error
- **THEN** an event at error or warning level describing the failure is recorded

## ADDED Requirements

### Requirement: Sign-in and sign-out go through the identity provider

The application SHALL sign users in through the identity provider's OIDC authorization-code flow with PKCE and an account selection prompt, SHALL require an e-mail claim, SHALL keep the session in a signed cookie that expires after one week, and SHALL return the browser to the originally requested address after sign-in. Sign-in SHALL be recorded as an informational event.

#### Scenario: A failed sign-in shows an error page
- **WHEN** the sign-in callback fails or the identity token carries no e-mail
- **THEN** the browser is sent to the authentication error page and no session is created

#### Scenario: Sign-in is recorded
- **WHEN** a user signs in successfully
- **THEN** an informational event naming the user is recorded

#### Scenario: A session expires after a week
- **WHEN** a session is older than one week
- **THEN** the user must sign in again

### Requirement: The application refuses to start without required configuration

In production the application SHALL require every mandatory environment setting (database, identity provider, session, administrator, build and service credentials) and SHALL fail when one is missing instead of using a default. Development, test and build runs MAY fall back to development defaults.

#### Scenario: Missing setting in production
- **WHEN** a mandatory setting is missing and the environment is production
- **THEN** the application fails with an error naming the missing setting

#### Scenario: Development defaults
- **WHEN** a mandatory setting is missing in development
- **THEN** a development default is used

### Requirement: Amounts are shown in the configured locale and currency

Monetary amounts SHALL be formatted with the configured locale and currency (default de-CH and CHF) and SHALL be rendered in the browser only; negative amounts SHALL be marked visually.

#### Scenario: Amount formatting
- **WHEN** a page shows a monetary amount
- **THEN** it is formatted with the configured locale and currency and negative values are styled as negative

### Requirement: The web application works as an installable app with an offline fallback

The application SHALL register a service worker that serves a cached offline page when a page request fails or does not answer within three seconds, and SHALL ping the health endpoint once a minute while the app is visible.

#### Scenario: Offline fallback
- **WHEN** a page request fails or times out and no cached response exists
- **THEN** the offline page is shown

#### Scenario: Keep-alive ping
- **WHEN** the app is visible in the browser
- **THEN** a ping to the health endpoint is sent every minute and stops while the app is hidden

## REMOVED Requirements

### Requirement: The web application uses a shared design language
**Reason**: Colours, fonts and spacing are visual styling in the shared stylesheet, not a testable behaviour contract.
**Migration**: None; the shared stylesheet is the source of truth.
