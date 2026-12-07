# Spec Delta

## ADDED Requirements

### Requirement: The development machine serves its development interfaces through the reverse proxy
The development machine SHALL serve a browser-based code server (port 8080), the opencode web interface (port 4096), Storybook (port 6006) and the application development server (port 3000), which are published through the reverse proxy on the development hostname. The code server and opencode run as supervised services; opencode works on the repository checkout in the development home.

#### Scenario: Code server is served

- **WHEN** a developer opens the code server through the proxy
- **THEN** it is served from the development machine

#### Scenario: Agent web interface is served

- **WHEN** a developer opens the opencode web interface through the proxy
- **THEN** it is served from the development machine and operates on the repository checkout in the development home

#### Scenario: Supervised services restart after a crash

- **WHEN** the SSH server, the code server or the opencode web server process exits
- **THEN** the machine restarts it

#### Scenario: Storybook is reachable while running

- **WHEN** a developer starts Storybook in the machine
- **THEN** the proxy publishes it on the Storybook port

#### Scenario: Development server is reachable on the development hostname

- **WHEN** a developer starts the application development server in the machine
- **THEN** the reverse proxy serves it on the development hostname

## MODIFIED Requirements

### Requirement: The development machine provides an SSH endpoint
The development machine SHALL run an SSH server reachable on port 2222, allowing only the development user `dev` and only public-key authentication, using a host key generated on first start and stored in the development home.

#### Scenario: SSH connection reaches the container

- **WHEN** a developer connects over SSH to port 2222
- **THEN** the connection reaches the container's SSH server for the user `dev`

#### Scenario: Password authentication is refused

- **WHEN** a client attempts to authenticate with a password
- **THEN** the attempt is refused

#### Scenario: Other users are refused

- **WHEN** a client attempts to log in as `root` or any user other than `dev`
- **THEN** the attempt is refused

### Requirement: The development machine prepares the repository on start
On start the development machine SHALL install the configured git identity, the developer's authorized public keys and a generated SSH key pair, and SHALL check out the configured repository into the development home unless the bootstrap is skipped. When the bootstrap cannot authenticate against GitHub it SHALL report the failure together with the public key to add and exit instead of coming up half-configured.

#### Scenario: Repository is checked out

- **WHEN** the development machine starts with an empty development home
- **THEN** the configured repository is cloned into the development home

#### Scenario: Failed GitHub authentication is reported

- **WHEN** the development machine cannot authenticate against GitHub
- **THEN** it reports the failure, prints the public key to add and exits with a failure status

#### Scenario: Bootstrap can be skipped

- **WHEN** the bootstrap is configured to be skipped
- **THEN** the machine starts without checking out the repository and without the GitHub authentication check

#### Scenario: Existing checkout is kept

- **WHEN** the development machine restarts with a repository already in the development home
- **THEN** the checkout and the generated keys are left unchanged

### Requirement: The development machine carries the toolchain the repository needs
The development machine SHALL provide the runtime, the package manager, the GitHub CLI, the PostgreSQL client tools and the agent tools (opencode, Claude Code, OpenSpec) the repository's workflow needs, in the versions configured for the image. It SHALL carry the operating-system dependencies of the Playwright browsers but SHALL NOT pre-install the browser binaries.

#### Scenario: Development server runs inside the machine

- **WHEN** a developer starts the application inside the development machine
- **THEN** it runs with the installed runtime and package manager

#### Scenario: Agent tools are installed

- **WHEN** a developer runs `opencode --version`, `claude --version` and `openspec --version` in a freshly built machine
- **THEN** all three report the versions configured for the image

#### Scenario: Browser binaries are installed on demand

- **WHEN** a developer runs the browser-dependent test suite for the first time
- **THEN** its operating-system dependencies are already present and only the browser binaries have to be downloaded

### Requirement: The opencode web server is protected by the development password
The opencode web server SHALL require basic auth with the user `opencode` and the development password. The code server has no login of its own and relies on the proxy's development login.

#### Scenario: Agent web interface requires the development password

- **WHEN** a client calls the opencode web server without credentials or with a wrong password
- **THEN** the request is refused, and it is accepted with the user `opencode` and the configured development password

## REMOVED Requirements

### Requirement: The development machine serves the browser-based development interfaces
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The development machine carries the current agent command-line tools
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
