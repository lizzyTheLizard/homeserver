## MODIFIED Requirements

### Requirement: Cash books are scoped to a project and a period

Cash SHALL present a user's books as a project and a period, with the journal, accounts, reports and closing pages all addressed by project and period; the accounts page ignores the period. Opening cash without an explicit project SHALL continue to the user's only project at the current period, or to the project list when there is none or several, and an unspecified period SHALL mean the current period. A project the user does not own SHALL be reported as not found.

#### Scenario: Opening cash with a single project
- **WHEN** the user owns exactly one cash project and opens the cash application
- **THEN** cash opens that project's journal for the current period

#### Scenario: Opening cash without a single project
- **WHEN** the user owns no project or several projects and opens the cash application
- **THEN** cash shows the user's project list

#### Scenario: The accounts page is addressed by project only
- **WHEN** the user opens the accounts page
- **THEN** the page shows that project's chart of accounts; the period in the address does not change it

#### Scenario: A period page is addressed by project and period
- **WHEN** the user opens the journal, reports or closing page
- **THEN** the page shows that project for the selected period

#### Scenario: A foreign or unknown project is not found
- **WHEN** the user opens a page of a project that does not exist or belongs to someone else
- **THEN** a project-not-found page is shown

### Requirement: Periods select the range being viewed

Cash SHALL accept a period of all history, the current period, a year, a month or a day, and SHALL treat a period written with a trailing plus as open-ended so that it runs to the end of the books. The current period SHALL be the previous calendar month, and all history SHALL span from the first to the last representable date.

#### Scenario: Open-ended period runs on
- **WHEN** the period is written with a trailing plus
- **THEN** the period has no end and includes everything from its start onwards

#### Scenario: Current period is the previous month
- **WHEN** the period is the current period
- **THEN** it covers the calendar month before the present one

#### Scenario: All history is unbounded
- **WHEN** the period is all history
- **THEN** it starts at the earliest representable date and ends at the latest

#### Scenario: Invalid period is rejected
- **WHEN** the period segment is not numeric or names no supported period
- **THEN** the page fails with an error instead of showing data

#### Scenario: An impossible date is adjusted
- **WHEN** the period names a day or month that does not exist, such as 2026-02-31
- **THEN** it is clamped to the nearest valid date rather than rejected
