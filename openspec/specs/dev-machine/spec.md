# dev-machine Specification

## Purpose

Defines the development machine: the container that gives developers an SSH and browser-based environment for this repository, and that runs the development server the deployment's development hostname points at when a developer starts it.

## Requirements

### Requirement: The development machine provides an SSH endpoint

The development machine SHALL run an SSH server reachable on port 2222, allowing only the development user `ubuntu` and only public-key authentication, using a host key generated on first start and stored in the development home.

#### Scenario: SSH connection reaches the container
- **WHEN** a developer connects over SSH to port 2222
- **THEN** the connection reaches the container's SSH server for the user `ubuntu`

#### Scenario: Password authentication is refused
- **WHEN** a client attempts to authenticate with a password
- **THEN** the attempt is refused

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

### Requirement: The development machine prepares the repository on start

On start the development machine SHALL install the configured git identity, the developer's authorized public keys and a generated SSH key pair, SHALL check out the configured repository into the development home unless the bootstrap is skipped, and SHALL NOT install an agent browser plugin. When the bootstrap cannot authenticate against GitHub it SHALL report the failure together with the public key to add and exit instead of coming up half-configured.

#### Scenario: Repository is checked out
- **WHEN** the development machine starts with an empty development home
- **THEN** the configured repository is cloned into the development home

#### Scenario: Failed GitHub authentication is reported
- **WHEN** the development machine cannot authenticate against GitHub
- **THEN** it reports the failure, prints the public key to add and exits with a failure status

#### Scenario: Bootstrap can be skipped
- **WHEN** the bootstrap is configured to be skipped
- **THEN** the machine starts without checking out the repository and without the GitHub authentication check

### Requirement: The development machine carries the toolchain the repository needs

The development machine SHALL provide the runtime, the package manager and the command-line tools the repository's build, tests and tooling need, so the development server and the test suites that do not need a browser can run inside it. It SHALL carry the operating-system dependencies of the Playwright browsers but SHALL NOT pre-install the browser binaries themselves, which a developer installs on demand.

#### Scenario: Development server runs inside the machine
- **WHEN** a developer starts the application inside the development machine
- **THEN** it runs with the installed runtime and package manager

#### Scenario: Browser binaries are installed on demand
- **WHEN** a developer runs the browser-dependent test suite for the first time
- **THEN** its operating-system dependencies are already present and only the browser binaries have to be downloaded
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
