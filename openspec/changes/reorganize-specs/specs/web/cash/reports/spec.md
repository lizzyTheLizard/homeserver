## ADDED Requirements

### Requirement: Reports offer to close or reopen the period

The reports page SHALL offer to reopen the period when the project's latest closing reaches the end of the selected period, and SHALL otherwise offer to close it, pre-filling the capital and profit accounts from the latest closing. Only a single month or a single year can be closed or reopened; for any other period the action SHALL fail with an error.

#### Scenario: Closed period offers reopening
- **WHEN** the latest closing date is on or after the period's last day
- **THEN** the reports page offers to reopen the period

#### Scenario: Open period offers closing
- **WHEN** the latest closing date is before the period's last day
- **THEN** the reports page offers to close the period

#### Scenario: A period that cannot be closed fails
- **WHEN** the user closes or reopens all history, an open-ended period or a single day
- **THEN** the action fails with an error and nothing is changed

## REMOVED Requirements

### Requirement: Reports expose the period's close or reopen action
**Reason**: Replaced by "Reports offer to close or reopen the period"; the page offers the action for every period and the action fails for periods that are not a single month or year, instead of hiding it.
**Migration**: See "Reports offer to close or reopen the period".
