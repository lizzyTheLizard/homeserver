# infrastructure/app Specification

## Purpose

Defines the backing services and shared runtime behaviour of the deployed applications: the production database shared by the web application, Wichteln and Casdoor, the schema migrations of the web application and Wichteln, Casdoor as the sign-in service, WAHA, and the start-up configuration of the web application and Wichteln. The service specs describe their own behaviour and do not repeat the migration mechanism.

## Requirements

### Requirement: Applications share one production database under table prefixes

The web application, Wichteln and Casdoor SHALL store their data in the one production PostgreSQL database `homeserver`; Wichteln SHALL use tables prefixed `wichteln_` and Casdoor tables prefixed `auth_`. None of them SHALL have a dedicated production database or volume, so the nightly backup includes all of them.

#### Scenario: Wichteln keeps its data under a prefix

- **WHEN** Wichteln stores a group, participant, wish or selection
- **THEN** it is written to `wichteln_` tables of the shared database

#### Scenario: Casdoor keeps its data under a prefix

- **WHEN** Casdoor stores users, organizations, applications or sessions
- **THEN** they are written to `auth_` tables of the shared database

#### Scenario: Prefixed tables are backed up

- **WHEN** the nightly backup runs
- **THEN** the `auth_` and `wichteln_` tables are in the dump

### Requirement: Schema migrations run at application start from append-only files

The web application and Wichteln SHALL apply the pending SQL files of their own `db/` folder in file-name order inside a transaction before first database use and record each one. They SHALL abort when an applied file was changed or removed or a pending file sorts before an applied one. In the web application a file whose name starts with the temporary prefix `XXX_` SHALL be executed without being recorded.

#### Scenario: Pending migrations are applied

- **WHEN** an application first uses a database with pending migrations
- **THEN** they are applied in file order and recorded

#### Scenario: A changed migration stops the application

- **WHEN** an applied migration file has changed or no longer exists
- **THEN** start-up fails instead of continuing against an inconsistent schema

#### Scenario: An out-of-order migration is refused

- **WHEN** a pending migration sorts before an already applied one
- **THEN** start-up fails

#### Scenario: A temporary migration is not recorded

- **WHEN** the web application finds a pending migration file starting with `XXX_`
- **THEN** it is executed but not recorded, so it runs again at the next start

#### Scenario: Concurrent Wichteln instances do not race

- **WHEN** two Wichteln instances start at the same time
- **THEN** the migrations are applied once, one instance after the other

### Requirement: Casdoor runs as an internal service with credentials from the environment

The stack SHALL run Casdoor as service `auth` from a version-pinned image in production mode with its public origin `https://auth.gutschi.site`, and its database credentials SHALL come from the stack's environment, not from the repository.

#### Scenario: Credentials come from the environment

- **WHEN** the `auth` service starts
- **THEN** it connects with the database password from the stack's environment file

### Requirement: WAHA is reachable only from inside the stack

WAHA SHALL run as a service with an API key from the environment (a fixed local key for the development instance) and its sessions in a named volume. It SHALL NOT be published or routed by nginx; the web application SHALL reach it by service name and API key.

#### Scenario: WAHA is not reachable from outside

- **WHEN** a client outside the stack requests WAHA
- **THEN** it is unreachable

#### Scenario: WhatsApp sessions survive a restart

- **WHEN** WAHA is re-created
- **THEN** its sessions are retained in the volume

### Requirement: Application settings come from the environment file and are required

The production web application SHALL receive its language-model, Microsoft, session and WAHA settings and Wichteln its session secret and administrator credentials, taken for Wichteln from `WICHTELN_`-prefixed variables of the environment file. The web application SHALL refuse to start when a required variable is missing.

#### Scenario: Wichteln settings are mapped

- **WHEN** the Wichteln service starts
- **THEN** its session secret and administrator credentials come from the `WICHTELN_` variables

#### Scenario: Missing configuration fails fast

- **WHEN** the web application starts in production without a required variable
- **THEN** it fails and reports the missing variable instead of using a default
