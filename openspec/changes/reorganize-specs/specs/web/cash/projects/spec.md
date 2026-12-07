# Spec Delta

## ADDED Requirements

### Requirement: The cash application lists the user's projects
The cash project list SHALL show a card per project owned by the signed-in user, archived projects included and marked as archived, and SHALL open a project's journal when its card is selected.

#### Scenario: Project cards open the journal

- **WHEN** the user selects a project card
- **THEN** that project's journal opens for the current period

#### Scenario: Archived projects stay listed

- **WHEN** the project list renders
- **THEN** archived projects are shown as well

## REMOVED Requirements

### Requirement: A cash project names a user's books
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The cash application lists the user's projects read-only
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Deleting a project deletes its books
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
