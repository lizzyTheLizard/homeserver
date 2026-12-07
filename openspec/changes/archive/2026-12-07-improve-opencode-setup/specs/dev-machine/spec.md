## MODIFIED Requirements

### Requirement: The development machine serves the browser-based development interfaces

The development machine SHALL serve a browser-based code server on port 8080 and the opencode web interface on port 4096, each reached through the reverse proxy on the deployment's development hostname. The opencode web server SHALL run as an always-on service of the machine, working on the repository checkout in the development home. The Storybook SHALL be reachable on its proxied port while a developer runs it.

#### Scenario: Code server is served
- **WHEN** a developer opens the code server through the proxy
- **THEN** it is served from the development machine

#### Scenario: Agent web interface is served
- **WHEN** a developer opens the opencode web interface through the proxy
- **THEN** it is served from the development machine and operates on the repository checkout in the development home

#### Scenario: Agent web interface survives a crash
- **WHEN** the opencode web server process exits
- **THEN** the machine restarts it

#### Scenario: Storybook is reachable while running
- **WHEN** a developer starts the Storybook in the machine
- **THEN** the proxy publishes it on the Storybook port

## ADDED Requirements

### Requirement: The development machine carries the current agent command-line tools

The development machine SHALL provide the opencode command-line tool and the Claude Code command-line tool, each installed in the version configured as a build argument, which the dependency updater keeps current, with its install-time scripts allowed, so that opencode can use a Claude Code subscription.

#### Scenario: Both tools are installed
- **WHEN** a developer runs `opencode --version` and `claude --version` in a freshly built machine
- **THEN** both report the versions configured as build arguments

#### Scenario: Install scripts have run
- **WHEN** the image is built
- **THEN** the install scripts of both tools have run, so their native binaries are in place

### Requirement: The opencode web server is protected by the development password

The opencode web server SHALL be started with the opencode 2 server command and SHALL require basic auth with the user `opencode` and the configured development password, which it receives from the machine's environment.

#### Scenario: Agent web interface requires the development password
- **WHEN** a client calls the opencode web server without credentials or with a wrong password
- **THEN** the request is refused, and it is accepted with the user `opencode` and the configured development password
