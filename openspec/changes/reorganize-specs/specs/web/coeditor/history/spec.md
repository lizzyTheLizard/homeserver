# Spec Delta

## MODIFIED Requirements

### Requirement: History search filters across all columns
The history page SHALL provide a search field that filters the listed discussions: text columns SHALL match case-insensitively anywhere in their value, the update-time column SHALL match at the start of its value, and a discussion SHALL remain listed when any column matches.

#### Scenario: Search matches any column
- **WHEN** the user enters text that appears in a discussion's title, context or text
- **THEN** that discussion remains listed

#### Scenario: Non-matching discussions are hidden
- **WHEN** the entered text appears in none of a discussion's columns
- **THEN** that discussion is not listed

### Requirement: History can be sorted by its columns
Clicking a column header SHALL sort the list by that column, in ascending order on the first click and descending on the second, and SHALL remove the sort on the third click, falling back to the most recently updated first. Selecting another column SHALL make it the primary sort, and earlier sorts SHALL remain as tie-breakers.

#### Scenario: Sorting by a column
- **WHEN** the user clicks a column header
- **THEN** the list is ordered ascending by that column

#### Scenario: A second click reverses the order
- **WHEN** the user clicks the same column header again
- **THEN** the list is ordered descending by that column

#### Scenario: A third click removes the sort
- **WHEN** the user clicks the same column header a third time
- **THEN** the list returns to the default order, most recently updated first

#### Scenario: Another column becomes the primary sort
- **WHEN** the user sorts by one column and then clicks another column header
- **THEN** the list is ordered by the second column first, ties keeping the earlier column's order

#### Scenario: Default order is by last update
- **WHEN** the history page opens
- **THEN** the list is ordered by last-update time, most recent first
