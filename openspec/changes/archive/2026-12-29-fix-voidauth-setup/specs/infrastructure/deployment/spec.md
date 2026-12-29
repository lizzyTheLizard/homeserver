# Spec Delta

## MODIFIED Requirements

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
