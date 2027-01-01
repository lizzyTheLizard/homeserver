# Spec Delta

## MODIFIED Requirements

### Requirement: Each application offers its pages as header links

The header SHALL show the signed-in user's applications that have pages of their own and, for the current application, links to its pages: the assistant application offers Assistant, History, WhatsApp, Microsoft and Skills, CoEditor offers Editor, Settings and History, the admin application offers Dashboard, Metrics, Config and Cash, and a cash project period offers Journal, Accounts, Reports and Closing.

#### Scenario: Assistant links

- **WHEN** a user is in the assistant application
- **THEN** the header links to Assistant, History, WhatsApp, Microsoft and Skills

#### Scenario: StartPage links

- **WHEN** the navigation renders
- **THEN** it offers no StartPage entry and no Favorites link, as the start page has no pages of its own

#### Scenario: CoEditor links

- **WHEN** a user is in CoEditor
- **THEN** the header links to Editor, Settings and History

#### Scenario: Cash links need a project period

- **WHEN** a user is on a cash page of a project and period
- **THEN** the header links to Journal, Accounts, Reports and Closing, and no page links are shown outside a project period
