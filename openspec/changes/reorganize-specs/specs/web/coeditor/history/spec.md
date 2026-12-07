# Spec Delta

## MODIFIED Requirements

### Requirement: History lists the user's discussions most recently updated first
The history page SHALL list only the signed-in user's discussions in a searchable and sortable table, showing each one's title, last-update time, context and text, ordered by their last update with the most recently updated first.

#### Scenario: Discussions are listed newest first

- **WHEN** the user has several discussions with different update times
- **THEN** the history lists them with the most recently updated discussion first

#### Scenario: Only the user's own discussions are listed

- **WHEN** other users have discussions
- **THEN** the history does not list them

#### Scenario: Entry shows the discussion's fields

- **WHEN** the history renders a discussion
- **THEN** the row shows its title, last-update time, context and text

#### Scenario: A discussion's context is listed

- **WHEN** a command has been executed on a discussion
- **THEN** the history shows the discussion with the context it was run with

## REMOVED Requirements

### Requirement: History shows a discussion's title, update time, context and text
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: History search filters across all columns
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: History can be sorted by its columns
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
