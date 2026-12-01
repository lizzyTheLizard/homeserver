## ADDED Requirements

### Requirement: Casdoor runs as its own internal service

The stack SHALL run Casdoor as its own service named `auth` on the shared network, from a published image pinned to an exact version, and SHALL NOT publish it outside the stack; it is reached only through the reverse proxy. The service SHALL start only after the production database reports healthy, and SHALL report its health through a probe of its own HTTP endpoint.

#### Scenario: Casdoor is internal
- **WHEN** the stack is running
- **THEN** Casdoor is reachable directly only from the stack's network, and from outside only through nginx

#### Scenario: Casdoor waits for its database
- **WHEN** the `auth` service starts
- **THEN** it starts only after the shared production database reports healthy

#### Scenario: Casdoor reports its health
- **WHEN** Casdoor's probe fails
- **THEN** the stack reports the `auth` service as unhealthy

### Requirement: Casdoor stores its data in the shared database under a prefix

Casdoor SHALL store its data in the shared production database under `auth_`-prefixed tables and SHALL NOT use a dedicated database of its own. Its database connection credentials SHALL come from environment variables of the stack and SHALL NOT be written into the repository.

#### Scenario: Casdoor keeps its data in the shared database under a prefix
- **WHEN** Casdoor stores users, organizations, applications or sessions
- **THEN** the data is written to the shared production database in `auth_`-prefixed tables and no dedicated Casdoor database exists

#### Scenario: Credentials come from the environment
- **WHEN** the `auth` service starts
- **THEN** it connects to the production database with credentials taken from the stack's environment variables

#### Scenario: Casdoor data is part of the nightly backup
- **WHEN** the nightly backup of the production database runs
- **THEN** the `auth_` tables are included in the dump

### Requirement: The auth hostname is served by DNS, certificate and nginx

The zone SHALL contain an address record for `auth.gutschi.site` pointing at the host address, the certificate service SHALL issue and renew a certificate for it, and nginx SHALL redirect its plain HTTP requests to HTTPS (still serving the ACME challenge) and terminate TLS with that certificate, forwarding every request to the `auth` service, including WebSocket upgrades.

#### Scenario: The name resolves
- **WHEN** a client queries `auth.gutschi.site`
- **THEN** the name server answers authoritatively with the host's address

#### Scenario: Plain HTTP is redirected
- **WHEN** a request for `auth.gutschi.site` arrives over plain HTTP that is not an ACME challenge or the health endpoint
- **THEN** it is redirected to HTTPS

#### Scenario: All requests reach Casdoor
- **WHEN** a request arrives for `auth.gutschi.site` over HTTPS
- **THEN** nginx terminates TLS with the certificate of that hostname and forwards the request, with the original host and client address headers, to the `auth` service

#### Scenario: Certificate is renewed
- **WHEN** the certificate for `auth.gutschi.site` approaches expiry
- **THEN** the certificate service renews it through the webroot challenge and nginx serves the renewed certificate without a manual restart
