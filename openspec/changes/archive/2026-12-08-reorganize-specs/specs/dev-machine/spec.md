# Spec Delta

## ADDED Requirements

### Requirement: The development machine accepts key-based SSH connections
The development machine SHALL run an SSH server reachable on port 2222, allowing only the development user `dev` and only public-key authentication, using a host key generated on first start and stored in the development home.

#### Scenario: Key-based connection opens a session

- **WHEN** a developer connects over SSH to port 2222 as `dev` with an authorized key
- **THEN** the session opens

#### Scenario: Host key survives a restart

- **WHEN** the development machine restarts
- **THEN** its SSH server presents the same host key as before

#### Scenario: Password authentication is refused

- **WHEN** a client attempts to authenticate with a password
- **THEN** the attempt is refused

#### Scenario: Other users are refused

- **WHEN** a client attempts to log in as `root` or any user other than `dev`
- **THEN** the attempt is refused

### Requirement: The development machine serves its development tools on fixed ports
The development machine SHALL run a browser-based code server (port 8080) and the opencode web interface (port 4096), which works on the repository checkout in the development home. It SHALL serve Storybook (port 6006) and the application development server (port 3000) while a developer runs them.

#### Scenario: Code server is running

- **WHEN** the development machine has started
- **THEN** the code server listens on port 8080

#### Scenario: Agent web interface works on the checkout

- **WHEN** a developer opens the opencode web interface on port 4096 after the machine has started
- **THEN** it responds there and operates on the repository checkout in the development home

#### Scenario: Storybook is served while running

- **WHEN** a developer starts Storybook in the machine
- **THEN** it listens on port 6006

#### Scenario: Development server is served while running

- **WHEN** a developer starts the application development server in the machine
- **THEN** it listens on port 3000

### Requirement: The development machine restarts crashed services
The development machine SHALL run the SSH server, the code server and the opencode web server as supervised services and restart each of them when it exits.

#### Scenario: Supervised services restart after a crash

- **WHEN** the SSH server, the code server or the opencode web server process exits
- **THEN** the machine restarts it

### Requirement: The development machine carries the agent tools the repository needs
The development machine SHALL provide the agent tools (opencode, Claude Code, OpenSpec) the repository's workflow needs, in the versions configured for the image. It SHALL carry the operating-system dependencies of the Playwright browsers; the browser binaries are downloaded on demand.

#### Scenario: Agent tools are installed

- **WHEN** a developer runs `opencode --version`, `claude --version` and `openspec --version` in a freshly built machine
- **THEN** all three report the versions configured for the image

#### Scenario: Browser binaries are installed on demand

- **WHEN** a developer runs the browser-dependent test suite for the first time
- **THEN** its operating-system dependencies are already present and only the browser binaries have to be downloaded

### Requirement: The opencode web server requires the development password
The opencode web server SHALL require basic auth with the user `opencode` and the development password.

#### Scenario: Request without or with a wrong password is refused

- **WHEN** a client calls the opencode web server without credentials or with a wrong password
- **THEN** the request is refused

#### Scenario: Request with the development password is accepted

- **WHEN** a client calls the opencode web server with the user `opencode` and the configured development password
- **THEN** the request is accepted

## MODIFIED Requirements

### Requirement: The development machine prepares the repository on start
On start the development machine SHALL install the configured git identity, the developer's authorized public keys and a generated key pair for GitHub and, unless the bootstrap is skipped, SHALL verify access to GitHub and check out the configured repository into the development home. When the bootstrap cannot authenticate against GitHub it SHALL report the failure together with the public key to add and exit instead of coming up half-configured.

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

## REMOVED Requirements

### Requirement: The development machine provides an SSH endpoint
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The development machine serves the browser-based development interfaces
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The development machine carries the toolchain the repository needs
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The development machine carries the current agent command-line tools
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The opencode web server is protected by the development password
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
