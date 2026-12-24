# Spec Delta

## ADDED Requirements

### Requirement: Participants keep seeing their own wish in the selection phase

The group page SHALL show a participant their own wish, read-only with title and description, for as long as the group is in the selection phase, regardless of whether they have already chosen a wish. The own wish SHALL be shown separately from the selectable wishes.

#### Scenario: Own wish is shown before choosing

- **WHEN** a participant who has not yet chosen a wish opens the group page in the selection phase
- **THEN** the page shows their own wish with title and description, read-only, apart from the list of selectable wishes

#### Scenario: Own wish is shown after choosing

- **WHEN** a participant who has chosen a wish opens the group page in the selection phase
- **THEN** the page shows both the wish they chose and their own wish, read-only

#### Scenario: Own wish cannot be changed

- **WHEN** a participant views their own wish in the selection phase
- **THEN** the page offers no way to edit it

#### Scenario: Own wish is private to its author

- **WHEN** another participant opens the group page in the selection phase
- **THEN** that participant sees the wish only through the selection rules, without any indication of its author
