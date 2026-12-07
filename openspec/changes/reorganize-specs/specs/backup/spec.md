# Spec Delta

## ADDED Requirements

### Requirement: The production database is dumped on a schedule
The backup service SHALL take a full dump of the production database on the configured cron schedule, or once on demand, and store it in the local backup directory. A failed run SHALL be reported and the schedule SHALL continue with the next run; a run that is due while another is still running SHALL be skipped.

#### Scenario: Nightly dump is written

- **WHEN** the configured backup schedule fires
- **THEN** a full dump of the production database is written to the local backup directory

#### Scenario: A backup can be taken by hand

- **WHEN** an operator asks for one additional backup while the scheduled service is running
- **THEN** one additional backup runs immediately, the process exits with a failure code if it failed, and the schedule of the running service is not changed

#### Scenario: A failed dump keeps nothing partial

- **WHEN** the dump fails
- **THEN** the partial file is removed and the failure is reported

#### Scenario: A failed run does not stop the schedule

- **WHEN** a scheduled backup fails
- **THEN** the failure is reported and the service waits for the next scheduled time

#### Scenario: An overlapping run is skipped

- **WHEN** a backup is still running when the next scheduled time arrives
- **THEN** the new run is skipped and the running one continues

### Requirement: The backup service validates its configuration at start-up
The backup service SHALL fail at start-up when its configuration is missing or invalid.

#### Scenario: Missing configuration stops the service

- **WHEN** a required backup setting is missing
- **THEN** the service fails at start-up instead of scheduling a backup that cannot run

#### Scenario: A backup directory that cannot be written stops the service

- **WHEN** the service cannot write to the backup directory
- **THEN** it fails at start-up and names the directory

#### Scenario: An invalid schedule stops the service

- **WHEN** the schedule is not a valid cron expression
- **THEN** the service fails at start-up

### Requirement: Old local dumps are deleted after a successful upload
The backup service SHALL delete its own local dump files older than the configured retention in days after a successful upload.

#### Scenario: Old dumps are deleted

- **WHEN** a dump was uploaded successfully and a local dump file of this service is older than the configured retention
- **THEN** that dump file is deleted and other files in the directory are left alone

### Requirement: Every backup run is reported by email
The backup service SHALL send an email through Brevo to the configured recipient when a run fails, naming the error, and when a run succeeds, naming the dump and its size, unless the success mail is switched off; in development no mail is sent. A mail that cannot be sent SHALL be logged, and the backup keeps its own outcome.

#### Scenario: A failed backup sends a failure mail

- **WHEN** a backup run fails (dump or upload)
- **THEN** a failure mail with the error is sent to the configured recipient

#### Scenario: A successful backup sends a success mail

- **WHEN** a backup run succeeds and the success mail is not switched off
- **THEN** a success mail naming the dump and its size is sent to the configured recipient

#### Scenario: The success mail can be switched off

- **WHEN** the success mail is switched off by configuration and a backup run succeeds
- **THEN** no mail is sent, while a failing run still sends its failure mail

#### Scenario: Development never sends mail

- **WHEN** the service runs in development
- **THEN** no mail is sent to Brevo

#### Scenario: A mail that cannot be sent does not affect the backup

- **WHEN** Brevo rejects a mail or is unreachable
- **THEN** the problem is logged, the backup keeps its own outcome and the schedule continues

### Requirement: A rotated OneDrive refresh token is logged
When Microsoft issues a new refresh token during an upload, the backup service SHALL log it so the operator can replace the configured token, and SHALL otherwise continue with the upload.

#### Scenario: New token is logged

- **WHEN** the token response contains a new refresh token
- **THEN** the service logs a message with the new token and continues the upload

#### Scenario: Token request fails

- **WHEN** Microsoft refuses the token request
- **THEN** the run fails with the response status and the failure is reported

## MODIFIED Requirements

### Requirement: Backups are uploaded to OneDrive
The backup service SHALL upload each dump to a personal OneDrive through the Microsoft Graph API using a delegated refresh token, SHALL target the configured folder and replace an existing file of the same name, and SHALL keep the local copy when the upload fails.

#### Scenario: Dump is uploaded

- **WHEN** a dump completes and OneDrive is reachable
- **THEN** the dump is uploaded to the configured OneDrive folder, replacing any file of the same name

#### Scenario: Upload failure keeps the local copy

- **WHEN** the upload fails
- **THEN** the local dump is kept and the failure is reported

## REMOVED Requirements

### Requirement: The production database is backed up nightly
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The backup is built, checked and published like the other services
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.

### Requirement: The outcome of every backup is reported by email
**Reason**: Dropped or merged in the manual review.
**Migration**: Covered by the remaining requirements of this capability or no longer relevant.
