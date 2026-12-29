# dev-machine Specification

## Purpose

The development container: it gives developers SSH access and browser-based access to this repository through a code server and opencode, and hosts Storybook and the application development server while a developer runs them.

## Requirements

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

### Requirement: The development machine carries the agent tools the repository needs

The development machine SHALL provide the agent tools (opencode, Claude Code, OpenSpec) the repository's workflow needs, in the versions configured for the image. It SHALL carry the operating-system dependencies of the Playwright browsers; the browser binaries are downloaded on demand.

#### Scenario: Agent tools are installed

- **WHEN** a developer runs `opencode --version`, `claude --version` and `openspec --version` in a freshly built machine
- **THEN** all three report the versions configured for the image

#### Scenario: Browser binaries are installed on demand

- **WHEN** a developer runs the browser-dependent test suite for the first time
- **THEN** its operating-system dependencies are already present and only the browser binaries have to be downloaded

### Requirement: The agent temporary directory is writable by the development user

The development machine SHALL provide the directory `/tmp/opencode`, owned by and writable for the development user `dev`.

#### Scenario: Agent writes a temporary file

- **WHEN** `dev` creates a file in `/tmp/opencode` in a freshly created machine
- **THEN** the file is created without elevated privileges

### Requirement: The opencode web server requires the opencode password

The development machine SHALL protect the opencode API with basic auth, user `opencode` and the configured opencode password. Without a configured password it SHALL still require one, generated at random. A changed password SHALL apply after the machine is re-created.

#### Scenario: Request with the password is accepted

- **WHEN** a client calls the opencode API with the user `opencode` and the configured password
- **THEN** the request is accepted

#### Scenario: Request without or with a wrong password is refused

- **WHEN** a client calls the opencode API without credentials or with a wrong password
- **THEN** the request is refused

#### Scenario: No password is configured

- **WHEN** the machine starts without an opencode password
- **THEN** the opencode API still refuses requests without credentials
