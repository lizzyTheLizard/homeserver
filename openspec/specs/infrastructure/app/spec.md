# infrastructure/app Specification

## Purpose

Defines the backing services and shared runtime behaviour of the deployed applications: the production database shared by the web application, Wichteln and VoidAuth, the schema migrations of the web application and Wichteln, VoidAuth as the single sign-in service with its declared clients, self-registration and groups, and the Wichteln settings.

## Requirements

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

### Requirement: Wichteln needs a session secret and identity provider settings

Wichteln SHALL be unhealthy and answer 503 while its session secret or its identity provider settings (issuer, client id and client secret) are not configured.

#### Scenario: Wichteln without its settings

- **WHEN** the Wichteln service starts without a session secret or without the issuer, client id or client secret
- **THEN** it reports unhealthy and answers 503

### Requirement: Applications share one production database

The web application, Wichteln and VoidAuth SHALL store their data in the one production PostgreSQL database `homeserver`; Wichteln SHALL use tables prefixed `wichteln_` and VoidAuth SHALL use its own schema `voidauth`.

#### Scenario: Wichteln keeps its data under a prefix

- **WHEN** Wichteln stores a group, participant, wish or selection
- **THEN** it is written to `wichteln_` tables of the shared database

#### Scenario: VoidAuth keeps its data in its own schema

- **WHEN** VoidAuth stores users, groups, sessions or keys
- **THEN** they are written to the schema `voidauth` of the shared database, not to the tables of the other applications

#### Scenario: The schema is prepared once by hand

- **WHEN** an operator runs the documented commands against the production database before the first start
- **THEN** the role `voidauth` and its schema exist, running the commands again changes nothing, and VoidAuth can store its data

### Requirement: VoidAuth runs as the single identity provider on its public origin

The stack SHALL run exactly one VoidAuth instance as service `auth`, serving `https://auth.gutschi.site`, for development and production alike.

#### Scenario: VoidAuth is served on its public origin

- **WHEN** a client opens `https://auth.gutschi.site`
- **THEN** the VoidAuth sign-in page answers

#### Scenario: One instance serves both environments

- **WHEN** the development machine's application or Wichteln signs a user in
- **THEN** the same VoidAuth instance as in production is used

### Requirement: OIDC clients are declared by the stack's configuration

The OIDC clients `web` and `wichteln` SHALL be declared by environment variables of the VoidAuth service, with their production and development redirect addresses, and need no manual setup in VoidAuth's interface. The client `web` SHALL be restricted to the group `web`.

#### Scenario: A client works on a fresh instance

- **WHEN** VoidAuth is started for the first time with the declared clients
- **THEN** the web application and Wichteln can sign users in without any client being created by hand

#### Scenario: Development redirect addresses are accepted

- **WHEN** the application or Wichteln started on the development machine redirects to VoidAuth with its development callback address
- **THEN** VoidAuth accepts the request for the same client as in production

### Requirement: Visitors can register themselves and reset their password

VoidAuth SHALL let visitors register themselves with a username, an e-mail address and a password without approval by an administrator, SHALL verify the e-mail address by mail and SHALL let users reset a forgotten password by mail. A self-registered user SHALL belong to no group.

#### Scenario: Self-registration needs no approval

- **WHEN** a visitor registers with a username, an e-mail address and a password and confirms the e-mail address
- **THEN** the user can sign in without any administrator action

#### Scenario: A self-registered user has no privileges

- **WHEN** a user has registered themselves
- **THEN** they are in no group, so they can use Wichteln but not the web application and not the internal tools

#### Scenario: Password reset by mail

- **WHEN** a user asks to reset a forgotten password
- **THEN** they receive a mail with a link to set a new one

### Requirement: Group membership is managed by administrators in VoidAuth

The groups `admin`, `dev`, `web`, `web_admin`, `assistant` and `wichteln-admin` SHALL be assigned to users only by a VoidAuth administrator.

#### Scenario: A user cannot grant themselves a group

- **WHEN** a user registers or edits their own profile
- **THEN** their groups do not change

### Requirement: The web client may return to the application after sign-out

The declared client `web` SHALL allow VoidAuth to return the browser, after a sign-out, to the logged-out page of the production and of the development application.

#### Scenario: Sign-out returns to the application

- **WHEN** a user of the production or development application confirms the sign-out at VoidAuth
- **THEN** the browser returns to that application's logged-out page
