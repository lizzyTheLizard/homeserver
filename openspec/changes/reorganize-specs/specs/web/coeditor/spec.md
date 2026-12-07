# Spec Delta

## ADDED Requirements

### Requirement: CoEditor keeps each user's data separate
CoEditor SHALL keep each user's templates, profiles, discussions and commands separate from every other user's.

#### Scenario: CoEditor data is per user

- **WHEN** a user views or changes templates, profiles, discussions or commands
- **THEN** only their own records are read or written

#### Scenario: Another user's discussion is not available

- **WHEN** a user opens a discussion that belongs to another user, or executes a command on it
- **THEN** the discussion is reported as not found or the command fails, and nothing of that discussion is used or changed

## REMOVED Requirements

### Requirement: CoEditor is per-user
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
