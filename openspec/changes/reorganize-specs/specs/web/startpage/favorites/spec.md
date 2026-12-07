# Spec Delta

## ADDED Requirements

### Requirement: A favorite is saved only with valid input
Saving a favorite SHALL require a whole position that is not negative, a name that is not empty and a URL that is not empty; the description may be empty.

#### Scenario: Empty name or URL is rejected
- **WHEN** a favorite is saved with an empty name or an empty URL
- **THEN** the save is rejected

#### Scenario: Negative position is rejected
- **WHEN** a favorite is saved with a negative position
- **THEN** the save is rejected

## MODIFIED Requirements

### Requirement: Favorites are listed by position and name
The favorites page SHALL list the signed-in user's favorites ordered by position and then by name, showing the position, name, URL and description, and SHALL offer a search that keeps a favorite when a text column contains the entered value, ignoring case, or the position starts with it.

#### Scenario: Favorites are ordered
- **WHEN** the user has several favorites
- **THEN** they are listed by ascending position, ties broken by name

#### Scenario: Search filters the list
- **WHEN** the user enters text into the search
- **THEN** only favorites whose name, URL or description contain that text, ignoring case, or whose position starts with it, remain listed

### Requirement: Favorites are created, edited and deleted
The favorites page SHALL let the user create a favorite with a position, a name, a URL and an optional description, edit an existing one and delete one after confirming the deletion, and SHALL record an informational event for each save and each deletion of an existing favorite.

#### Scenario: Creating and editing a favorite
- **WHEN** the user saves a favorite
- **THEN** it is stored, appears in the list and an informational event is recorded

#### Scenario: Deleting a favorite
- **WHEN** the user confirms deleting a favorite
- **THEN** the favorite is removed from the list

#### Scenario: Deleting an unknown favorite is harmless
- **WHEN** a favorite that does not exist is deleted
- **THEN** the request reports success without changing anything

### Requirement: A new favorite takes the next free position
A newly created favorite SHALL default to one position past the highest position in the user's list, and to position 1 when the list is empty.

#### Scenario: New favorite is appended
- **WHEN** the user opens the form for a new favorite and the user already has favorites
- **THEN** the position defaults to the highest existing position plus one

#### Scenario: The first favorite starts at the first position
- **WHEN** the user opens the form for a new favorite and the user has no favorites
- **THEN** the position defaults to 1

### Requirement: Only the user's own favorites are accessible
Reading, saving and deleting favorites SHALL be limited to the signed-in user's own favorites.

#### Scenario: Another user's favorite is not modified
- **WHEN** a save or delete targets a favorite that belongs to another user
- **THEN** the save is rejected and a delete changes nothing

## REMOVED Requirements

### Requirement: A favorite is an ordered named link
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: Favorite input is validated
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
