# web/cash/projects Specification

## Purpose

Defines how the cash application lists a user's projects and opens them. Creating, changing and deleting projects is done by the administrator in the admin application.

## Requirements

### Requirement: The cash application lists the user's projects

The cash project list SHALL show a card per project owned by the signed-in user, archived projects included, and SHALL open a project's journal for the current period when its card is selected.

#### Scenario: Project cards open the journal

- **WHEN** the user selects a project card
- **THEN** that project's journal opens for the current period

#### Scenario: Archived projects stay listed

- **WHEN** the project list renders
- **THEN** archived projects are shown as well
