# infrastructure/app Specification

## Purpose

Defines the backing services and shared runtime behaviour of the deployed applications: the production database shared by the web application, Wichteln and VoidAuth, the schema migrations of the web application and Wichteln, VoidAuth as the single sign-in service with its declared clients, self-registration and groups, and the Wichteln settings.

## Requirements

### Requirement: Applications share one production database with table prefixes

The web application, Wichteln and Casdoor SHALL store their data in the one production PostgreSQL database `homeserver`; Wichteln SHALL use tables prefixed `wichteln_` and Casdoor tables prefixed `auth_`.

#### Scenario: Wichteln keeps its data under a prefix

- **WHEN** Wichteln stores a group, participant, wish or selection
- **THEN** it is written to `wichteln_` tables of the shared database

#### Scenario: Casdoor keeps its data under a prefix

- **WHEN** Casdoor stores users, organizations, applications or sessions
- **THEN** they are written to `auth_` tables of the shared database

### Requirement: Schema migrations run at application start from append-only files

The web application and Wichteln SHALL apply the pending SQL files of their own `db/` folder in file-name order inside a transaction before first database use and record each one, applying them once even when several Wichteln instances start together. They SHALL abort when an applied file was changed or removed or a pending file sorts before an applied one. In the web application a file whose name starts with the temporary prefix `XXX_` SHALL be executed without being recorded.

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

### Requirement: Casdoor runs in production mode on its public origin

The stack SHALL run Casdoor as service `auth` in production mode on the shared production database, with its public origin `https://auth.gutschi.site`.

#### Scenario: Casdoor is served on its public origin

- **WHEN** a client opens `https://auth.gutschi.site`
- **THEN** the Casdoor sign-in service answers

### Requirement: Wichteln needs a session secret and administrator account

Wichteln SHALL be unhealthy and answer 503 while its session secret or its administrator user and password are not configured.

#### Scenario: Wichteln without its settings

- **WHEN** the Wichteln service starts without a session secret or administrator user and password
- **THEN** it reports unhealthy and answers 503
