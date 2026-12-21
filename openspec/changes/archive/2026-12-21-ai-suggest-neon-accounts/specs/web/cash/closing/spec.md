# Spec Delta

## ADDED Requirements

### Requirement: The monthly closing suggests accounts for imported Neon rows

When the Neon step is shown, the monthly closing SHALL automatically request account suggestions without any user action, while the user can already work on the rows. The suggestion SHALL use the accounts of the project and the assignments made in the project's most recent finished monthly closings, SHALL cover only rows that have no account yet, and SHALL only be pre-filled in the form for the user to review.

#### Scenario: Suggestions are pre-filled

- **WHEN** the Neon step is opened and earlier closings assigned rows with the same description or subject to an account
- **THEN** the matching unassigned rows get that account and a comment pre-filled and nothing is booked until the user saves

#### Scenario: Suggestions can be changed

- **WHEN** the user changes or clears a suggested account before saving
- **THEN** the transactions are created from the user's final choice

#### Scenario: Manual assignments are kept

- **WHEN** the user has already chosen an account for a row before the suggestions arrive
- **THEN** that row is left unchanged

### Requirement: Suggestions are made only when reasonably certain

A row SHALL receive a suggested account only when it clearly matches the earlier assignments or the account's purpose; otherwise it SHALL stay unassigned. A suggestion naming an account that does not belong to the project SHALL be ignored.

#### Scenario: Uncertain row stays unassigned

- **WHEN** a row has no clear match in the earlier assignments
- **THEN** the row stays without an account

#### Scenario: Unknown account is ignored

- **WHEN** the suggestion refers to an account that is not part of the project
- **THEN** the row stays without an account

### Requirement: Suggestion failures do not block the closing

When no suggestion can be obtained, the monthly closing SHALL report an error and the user SHALL still be able to assign accounts manually and save.

#### Scenario: LLM unavailable

- **WHEN** the LLM request fails or returns an unusable answer
- **THEN** an error is shown, no row is changed and manual assignment and saving still work

#### Scenario: No earlier closings

- **WHEN** the project has no finished monthly closing yet
- **THEN** suggestions are still requested from the accounts alone and uncertain rows stay unassigned
