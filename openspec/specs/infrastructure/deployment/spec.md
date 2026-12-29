# infrastructure/deployment Specification

## Purpose

Defines the docker-compose stack that runs the production and development services on the home server: which services exist, how they start and heal, which images and volumes they use and which ports leave the stack.

## Requirements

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

### Requirement: Services restart automatically except the certificate client

Every service SHALL restart automatically unless it was stopped deliberately, except the certificate client, which SHALL NOT be restarted.

#### Scenario: A crashed service is restarted

- **WHEN** a service exits unexpectedly
- **THEN** the stack starts it again

#### Scenario: The certificate client does not restart on its own

- **WHEN** the certificate client's loop ends
- **THEN** it is not restarted automatically

### Requirement: Persistent state lives in named volumes and host directories

The production database, the development database, the development machine's home, the production WAHA sessions and the development WAHA sessions SHALL live in named volumes that survive stopping and re-creating the stack. Certificates, the ACME webroot and the nightly backups SHALL live in host directories.

#### Scenario: Data survives a stack restart

- **WHEN** the stack is stopped and started again
- **THEN** the databases, the development home and the WAHA sessions are retained

#### Scenario: Backups land on the host

- **WHEN** the backup service writes a dump
- **THEN** it appears in the `backup` folder of the stack's project directory on the host

### Requirement: Own images are pulled from GHCR

The web application, Wichteln, backup and development machine services SHALL use `ghcr.io/lizzythelizard/homeserver-<name>:latest`, pulled from GitHub Container Registry; the other services SHALL use published upstream images.

#### Scenario: Stack pulls the application images from GHCR

- **WHEN** the stack is deployed
- **THEN** each own service runs the `latest` image of its `homeserver-<name>` package from GHCR

### Requirement: Secrets and settings come from the stack's environment file

Passwords, keys and per-host settings SHALL be read from an untracked `.env` file next to the compose file; the repository provides only a placeholder template. These include the VoidAuth storage key, its database password, its OIDC client secrets, its SMTP credentials and the opencode password. The stack SHALL define no shared administrative, development or Wichteln administrator password. The opencode password is used by opencode alone. Only the unpublished development database and development WAHA use fixed values.

#### Scenario: The placeholder template starts the stack

- **WHEN** the stack is started with placeholder values from the template
- **THEN** every service that needs them starts with those values and none contains a real secret

#### Scenario: The environment file is not tracked

- **WHEN** the repository's ignore rules are applied
- **THEN** `infrastructure/.env` and the `certbot` folder are not committed

#### Scenario: No shared passwords exist

- **WHEN** the environment template and the compose file are read
- **THEN** they contain no administrative, development or Wichteln administrator password

### Requirement: The development services run beside production

The stack SHALL also run the development machine, a separate development database and a development WAHA with a fixed local key, none published to the host except the development machine's SSH port, so development data stays apart from production data.

#### Scenario: Development data is separate

- **WHEN** the development machine runs the application
- **THEN** it uses the development database and the development WAHA, not the production ones

### Requirement: Services start only after their dependencies are ready

nginx SHALL wait for the web application and VoidAuth to be healthy and for Wichteln to have started. The web application SHALL wait for the production database and WAHA to be healthy. Wichteln, the backup service and the database viewer SHALL wait for the production database to be healthy. VoidAuth SHALL wait for the production database to be healthy.

#### Scenario: Proxy waits for the application

- **WHEN** the stack starts and the web application is not yet healthy
- **THEN** nginx does not start until it reports healthy

#### Scenario: Proxy waits for the identity provider

- **WHEN** the stack starts and VoidAuth is not yet healthy
- **THEN** nginx does not start until it reports healthy

#### Scenario: Application waits for its dependencies

- **WHEN** the web application starts
- **THEN** it starts only after the production database and WAHA are healthy

#### Scenario: VoidAuth waits for the database

- **WHEN** the stack starts
- **THEN** VoidAuth starts only after the production database is healthy
