# Spec Delta

## ADDED Requirements

### Requirement: The agent temporary directory is writable by the development user

The development machine SHALL provide the directory `/tmp/opencode`, owned by and writable for the development user `dev`.

#### Scenario: Agent writes a temporary file

- **WHEN** `dev` creates a file in `/tmp/opencode` in a freshly created machine
- **THEN** the file is created without elevated privileges
