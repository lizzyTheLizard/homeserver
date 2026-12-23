# Spec Delta

## MODIFIED Requirements

### Requirement: The stack runs as one docker-compose project with minimal published ports

The deployment SHALL be one docker-compose stack whose services share one network and address each other by service name. It SHALL publish only nginx (80, 443, 8443, 8444, 8445), the name server (53 TCP and UDP) and the development machine's SSH port; every other service, including the databases, the application, Wichteln, VoidAuth, WAHA and the log and database viewers, SHALL be reachable only inside the stack.

#### Scenario: Services reach each other by name

- **WHEN** one service calls another
- **THEN** it uses the other service's name on the shared network

#### Scenario: Internal services are not published

- **WHEN** a client outside the stack tries to reach a database, the application, Wichteln, VoidAuth, WAHA or a viewer on its service port
- **THEN** it is unreachable; only the published ports of nginx, the name server and the development machine answer

### Requirement: Long-running services carry a health check

nginx, VoidAuth, the web application, Wichteln, WAHA, the production and development databases and the backup service SHALL carry a health check that probes them.

#### Scenario: An unhealthy service is reported

- **WHEN** a service's probe fails repeatedly
- **THEN** the stack reports that service as unhealthy

### Requirement: Secrets and settings come from the stack's environment file

Passwords, keys and per-host settings SHALL be read from an untracked `.env` file next to the compose file; the repository provides only a placeholder template. These include the VoidAuth storage key, its database password, its OIDC client secrets and its SMTP credentials. The stack SHALL define no shared administrative, development or Wichteln administrator password. Only the unpublished development database and development WAHA use fixed values.

#### Scenario: The placeholder template starts the stack

- **WHEN** the stack is started with placeholder values from the template
- **THEN** every service that needs them starts with those values and none contains a real secret

#### Scenario: The environment file is not tracked

- **WHEN** the repository's ignore rules are applied
- **THEN** `infrastructure/.env` and the `certbot` folder are not committed

#### Scenario: No shared passwords exist

- **WHEN** the environment template and the compose file are read
- **THEN** they contain no administrative, development or Wichteln administrator password

## REMOVED Requirements

### Requirement: Services start only after the dependencies that must be healthy

**Reason**: The auth proxy is gone and VoidAuth has its own dependencies.
**Migration**: See the renamed requirement.

## ADDED Requirements

### Requirement: Services start only after their dependencies are ready

nginx SHALL wait for the web application and VoidAuth to be healthy and for Wichteln to have started. The web application SHALL wait for the production database and WAHA to be healthy. Wichteln, the backup service and the database viewer SHALL wait for the production database to be healthy. VoidAuth SHALL wait for the production database to be healthy and for the preparation of its schema to have completed successfully.

#### Scenario: Proxy waits for the application

- **WHEN** the stack starts and the web application is not yet healthy
- **THEN** nginx does not start until it reports healthy

#### Scenario: Proxy waits for the identity provider

- **WHEN** the stack starts and VoidAuth is not yet healthy
- **THEN** nginx does not start until it reports healthy

#### Scenario: Application waits for its dependencies

- **WHEN** the web application starts
- **THEN** it starts only after the production database and WAHA are healthy

#### Scenario: VoidAuth waits for its schema

- **WHEN** the stack starts
- **THEN** VoidAuth starts only after the production database is healthy and its schema has been prepared
