## MODIFIED Requirements

### Requirement: The internal user interfaces are gated by basic auth

The log viewer and the database viewer SHALL require the administrative credential, and the code server and the Storybook SHALL require the development credential. The opencode web interface SHALL NOT be gated by the auth proxy; it SHALL require basic auth itself, with the development password. The auth proxy SHALL hash the configured passwords itself at start-up and SHALL NOT have a credential compiled into its configuration.

#### Scenario: Logs and database viewers require the administrative credential
- **WHEN** a client opens the log viewer or the database viewer
- **THEN** the administrative credential is required

#### Scenario: Development interfaces require the development credential
- **WHEN** a client opens the code server or the Storybook
- **THEN** the development credential is required

#### Scenario: The opencode web interface gates itself
- **WHEN** a client opens the opencode web interface
- **THEN** the development machine asks for the user `opencode` and the development password

#### Scenario: Credentials come from configuration
- **WHEN** the auth proxy starts
- **THEN** it derives its credentials from the configured administrative and development passwords

### Requirement: The opencode web interface is proxied on its own port

The reverse proxy SHALL publish the opencode web interface on port 8444 of the development hostname over TLS, forward it directly to the development machine without the auth proxy, and support long-lived streaming and WebSocket connections without dropping idle ones.

#### Scenario: Opencode is reached on its port
- **WHEN** a developer opens the development hostname on port 8444 with the user `opencode` and the development password
- **THEN** the opencode web interface is served

#### Scenario: Long-running agent responses are not cut
- **WHEN** an agent response streams or is silent for several minutes
- **THEN** the proxy keeps the connection open

#### Scenario: Auth proxy is not in the path
- **WHEN** a request for port 8444 is forwarded
- **THEN** it reaches the development machine directly and the auth proxy has no route for it
