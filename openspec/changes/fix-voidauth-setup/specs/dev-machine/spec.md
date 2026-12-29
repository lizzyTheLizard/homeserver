# Spec Delta

## ADDED Requirements

### Requirement: The opencode web server requires the opencode password

The development machine SHALL protect the opencode API with basic auth, user `opencode` and the configured opencode password. Without a configured password it SHALL NOT start opencode. A changed password SHALL apply after the machine is re-created.

#### Scenario: Request with the password is accepted

- **WHEN** a client calls the opencode API with the user `opencode` and the configured password
- **THEN** the request is accepted

#### Scenario: Request without or with a wrong password is refused

- **WHEN** a client calls the opencode API without credentials or with a wrong password
- **THEN** the request is refused

#### Scenario: No password is configured

- **WHEN** the machine starts without an opencode password
- **THEN** opencode does not listen and the log says why
