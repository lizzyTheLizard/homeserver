# Spec Delta

## ADDED Requirements

### Requirement: The dump covers every schema of the database

The production dump SHALL contain all schemas of the production database, including the schema of the identity provider, so that users, groups and keys can be restored together with the application data.

#### Scenario: Identity provider data is in the dump

- **WHEN** a dump is taken while VoidAuth has users in its schema
- **THEN** restoring the dump into an empty database restores those users together with the tables of the applications
