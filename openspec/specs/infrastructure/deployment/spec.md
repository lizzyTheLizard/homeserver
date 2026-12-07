# infrastructure/deployment Specification

## Purpose

Defines the docker-compose stack that runs the production and development services on the home server: which services exist, how they start and heal, which images and volumes they use and which ports leave the stack.

## Requirements

### Requirement: The stack runs as one docker-compose project with minimal published ports

The deployment SHALL be one docker-compose stack whose services share one network and address each other by service name. It SHALL publish only nginx (80, 443, 8443, 8444, 8445), the name server (53 TCP and UDP) and the development machine's SSH port (2222); every other service, including the databases, the application, Wichteln, Casdoor, WAHA, the log and database viewers and the auth proxy, SHALL be reachable only inside the stack.

#### Scenario: Services reach each other by name

- **WHEN** one service calls another
- **THEN** it uses the other service's name on the shared network

#### Scenario: Internal services are not published

- **WHEN** a client outside the stack tries to reach a database, the application, Wichteln, Casdoor, WAHA or a viewer on its service port
- **THEN** it is unreachable; only the published ports of nginx, the name server and the development machine answer

### Requirement: Services start only after the dependencies that must be healthy

nginx SHALL wait for the web application and the auth proxy to be healthy and for Wichteln and Casdoor to have started. The web application SHALL wait for the production database and WAHA to be healthy. Wichteln, Casdoor, the backup service and the database viewer SHALL wait for the production database to be healthy. The auth proxy SHALL start after the log and database viewers without waiting for their health.

#### Scenario: Proxy waits for the application

- **WHEN** the stack starts and the web application is not yet healthy
- **THEN** nginx does not start until it reports healthy

#### Scenario: Application waits for its dependencies

- **WHEN** the web application starts
- **THEN** it starts only after the production database and WAHA are healthy

#### Scenario: Viewers are ordered but not awaited

- **WHEN** the log or database viewer has not become healthy
- **THEN** the auth proxy still starts

### Requirement: Long-running services report their health

nginx, the auth proxy, the web application, Wichteln, WAHA, the production and development databases and the backup service SHALL carry a health check that probes them (their health or ping endpoint, database readiness, or for the backup service its running scheduler process). The stack SHALL report a failing service as unhealthy and, when brought up with waiting, return only once every health-checked service is healthy.

#### Scenario: An unhealthy service is reported

- **WHEN** a service's probe fails repeatedly
- **THEN** the stack reports that service as unhealthy

#### Scenario: The stack waits for healthy services

- **WHEN** the stack is brought up in wait mode
- **THEN** it returns only once every health-checked service is healthy

### Requirement: Services restart automatically except the certificate client

Every service SHALL restart automatically unless it was stopped deliberately, except the certificate client, which SHALL NOT be restarted.

#### Scenario: A crashed service is restarted

- **WHEN** a service exits unexpectedly
- **THEN** the stack starts it again

#### Scenario: The certificate client does not restart on its own

- **WHEN** the certificate client's loop ends
- **THEN** it is not restarted automatically

### Requirement: Persistent state lives in named volumes and host directories

The production database, the development database, the development machine's home, the production WAHA sessions and the development WAHA sessions SHALL live in named volumes that survive stopping and re-creating the stack. Certificates, the ACME webroot and the nightly backups SHALL live in host directories; the proxy and name server configuration SHALL be mounted read-only from the host.

#### Scenario: Data survives a stack restart

- **WHEN** the stack is stopped and started again
- **THEN** the databases, the development home and the WAHA sessions are retained

#### Scenario: Backups land on the host

- **WHEN** the backup service writes a dump
- **THEN** it appears in the `backup` folder of the stack's project directory on the host

### Requirement: Own images are pulled from GHCR and never built on the host

The web application, Wichteln, backup and development machine services SHALL use `ghcr.io/lizzythelizard/homeserver-<name>:latest`, pulled from GitHub Container Registry, pulled from GitHub Container Registry; the other services SHALL use published upstream images.

#### Scenario: Stack pulls the application images from GHCR

- **WHEN** the stack is deployed
- **THEN** each own service runs the `latest` image of its `homeserver-<name>` package from GHCR

### Requirement: Secrets and settings come from the stack's environment file

Passwords, keys and per-host settings SHALL be read from an untracked `.env` file next to the compose file, for which the repository provides only a placeholder template, including the production database password used by every service that connects to it and the application settings. Only the unpublished development database and development WAHA key use fixed credentials.

#### Scenario: The placeholder template starts the stack

- **WHEN** the stack is started with placeholder values from the template
- **THEN** every service that needs them starts with those values and none contains a real secret

#### Scenario: The environment file is not tracked

- **WHEN** the repository's ignore rules are applied
- **THEN** `infrastructure/.env` and the `certbot` folder are not committed

### Requirement: The development services run beside production

The stack SHALL run the development machine with its SSH port 2222 and its home in a named volume. It SHALL also run a separate development database and a development WAHA with a fixed local credential, neither published, so development data stays apart from production data.

#### Scenario: Development data is separate

- **WHEN** the development machine runs the application
- **THEN** it uses the development database and development WAHA, which it reaches by service name and whose connection settings live in `services/.env` in its home, not the production ones
