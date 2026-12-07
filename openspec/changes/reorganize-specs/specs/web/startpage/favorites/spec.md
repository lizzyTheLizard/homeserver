## MODIFIED Requirements

### Requirement: Favorites are listed by position and name

The favorites page SHALL list the signed-in user's favorites ordered by position and then by name, showing the position, name, URL and description, and SHALL offer a search that keeps a favorite when a text column contains the entered value, ignoring case, or the position starts with it.

#### Scenario: Favorites are ordered
- **WHEN** the user has several favorites
- **THEN** they are listed by ascending position, ties broken by name

#### Scenario: Search filters the list
- **WHEN** the user enters text into the search
- **THEN** only favorites whose name, URL or description contain that text, ignoring case, or whose position starts with it, remain listed

### Requirement: A new favorite takes the next free position

A newly created favorite SHALL default to one position past the highest position in the user's list, and to position 1 when the list is empty.

#### Scenario: New favorite is appended
- **WHEN** the user opens the form for a new favorite and the user already has favorites
- **THEN** the position defaults to the highest existing position plus one

#### Scenario: The first favorite starts at the first position
- **WHEN** the user opens the form for a new favorite and the user has no favorites
- **THEN** the position defaults to 1
