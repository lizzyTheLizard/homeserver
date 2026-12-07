# infrastructure/app Specification

## Purpose

Defines the backing services and shared runtime behaviour of the deployed applications: the shared production database and its migration mechanism, WAHA, Casdoor, and the start-up configuration of the web application.

## Requirements

### Requirement: Applications share one production database under table prefixes

The web application, Wichteln and Casdoor SHALL store their data in the one production PostgreSQL database `homeserver`; Wichteln SHALL use tables prefixed `wichteln_` and Casdoor tables prefixed `auth_`, and none of them SHALL have a dedicated database or volume. The nightly backup of that database therefore includes all of them.

#### Scenario: Wichteln keeps its data under a prefix

- **WHEN** Wichteln stores a group, participant, wish or selection
- **THEN** it is written to `wichteln_` tables of the shared database

#### Scenario: Casdoor keeps its data under a prefix

- **WHEN** Casdoor stores users, organizations, applications or sessions
- **THEN** they are written to `auth_` tables of the shared database

#### Scenario: Casdoor data is backed up

- **WHEN** the nightly backup runs
- **THEN** the `auth_` and `wichteln_` tables are in the dump

### Requirement: Schema migrations run at application start from append-only files

The web application and Wichteln SHALL apply the pending SQL files of their own `db/` folder in file-name order inside a transaction before first database use, recording each with its content hash in their own table (`migrations`, `wichteln_migrations`). They SHALL abort when an applied file was changed or removed or a pending file sorts before an applied one. Wichteln SHALL serialise concurrent starts with a database lock.

#### Scenario: Pending migrations are applied

- **WHEN** an application first uses a database with pending migrations
- **THEN** they are applied in file order and recorded

#### Scenario: A changed migration stops the application

- **WHEN** an applied migration file has changed or no longer exists
- **THEN** start-up fails instead of continuing against an inconsistent schema

#### Scenario: An out-of-order migration is refused

- **WHEN** a pending migration sorts before an already applied one
- **THEN** start-up fails

#### Scenario: Concurrent Wichteln instances do not race

- **WHEN** two Wichteln instances start at the same time
- **THEN** the migrations are applied once, one instance after the other

### Requirement: Casdoor runs as an internal service on the shared database

The stack SHALL run Casdoor as service `auth` from a version-pinned image in production mode, with its public origin `https://auth.gutschi.site`, using the shared production database with the `auth_` table prefix. It SHALL start only after that database is healthy, and its database credentials SHALL come from the stack's environment, not from the repository.

#### Scenario: Casdoor waits for its database

- **WHEN** the `auth` service starts
- **THEN** it starts only after the production database is healthy

#### Scenario: Credentials come from the environment

- **WHEN** the `auth` service starts
- **THEN** it connects with the database password from the stack's environment file

### Requirement: WAHA is reachable only from inside the stack

WAHA SHALL run as a service with the WEBJS engine, its dashboard and Swagger disabled, an API key from the environment (a fixed local key for the development instance) and its sessions in a named volume. It SHALL NOT be published or routed by nginx; the web application SHALL reach it by service name and API key.

#### Scenario: WAHA is not reachable from outside

- **WHEN** a client outside the stack requests WAHA
- **THEN** it is unreachable

#### Scenario: WhatsApp sessions survive a restart

- **WHEN** WAHA is re-created
- **THEN** its sessions are retained in the volume

### Requirement: The production web application is configured through its environment

The production web container SHALL receive its settings (`NODE_ENV=production`, application URL, database connection, WAHA address, and the language-model, Microsoft and session settings from the environment file) and SHALL need no other service for the assistant, Microsoft and WhatsApp features. It SHALL refuse to start when a required variable is missing.

#### Scenario: No assistant container exists

- **WHEN** the stack is running
- **THEN** the chat, Microsoft and WhatsApp features run in the web application alone plus WAHA and the database

#### Scenario: Missing configuration fails fast

- **WHEN** the web application starts in production without a required variable
- **THEN** it fails and reports the missing variable instead of using a default

### Requirement: Wichteln runs as its own internal service with its own settings

Wichteln SHALL run as a separate service, reachable only through nginx, with its session secret and administrator credentials taken from `WICHTELN_`-prefixed variables of the environment file, a health probe on `/api/health`, and a start only after the production database is healthy.

#### Scenario: Wichteln is internal

- **WHEN** the stack is running
- **THEN** Wichteln is reachable from outside only through nginx

#### Scenario: Wichteln settings are mapped

- **WHEN** the Wichteln service starts
- **THEN** its session secret and administrator credentials come from the `WICHTELN_` variables
