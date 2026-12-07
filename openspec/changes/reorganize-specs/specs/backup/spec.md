## MODIFIED Requirements

### Requirement: The production database is backed up nightly

The backup service SHALL take a full custom-format dump of the production database on the schedule given by its required schedule setting (3:00 every night in the stack), SHALL store it in the local backup directory, and SHALL delete local dumps older than the configured retention in days (31 in the stack) after a successful upload. It SHALL fail at start-up when a required setting is missing.

#### Scenario: Nightly dump is written
- **WHEN** the configured backup schedule fires
- **THEN** a full dump of the production database is written to the local backup directory

#### Scenario: A backup can be taken by hand
- **WHEN** the service is started with `--now` while the scheduled service is running
- **THEN** one additional backup runs immediately, the process exits with a failure code if it failed, and the schedule of the running service is not changed

#### Scenario: Old dumps are deleted
- **WHEN** a dump was uploaded successfully and a local dump is older than the configured retention
- **THEN** that local dump is deleted

#### Scenario: A failed dump keeps nothing partial
- **WHEN** the dump fails
- **THEN** the partial file is removed and the failure is reported

#### Scenario: Missing configuration stops the service
- **WHEN** a required backup setting is missing
- **THEN** the service fails at start-up instead of scheduling a backup that cannot run

#### Scenario: A backup directory that cannot be written stops the service
- **WHEN** the service cannot write to the backup directory
- **THEN** it fails at start-up and names the directory

#### Scenario: An invalid schedule stops the service
- **WHEN** the schedule is not a valid cron expression
- **THEN** the service fails at start-up

#### Scenario: A failed run does not stop the schedule
- **WHEN** a scheduled backup fails
- **THEN** the failure is reported and the service waits for the next scheduled time

#### Scenario: An overlapping run is skipped
- **WHEN** a backup is still running when the next scheduled time arrives
- **THEN** the new run is skipped and the running one continues

### Requirement: Backups are uploaded to OneDrive

The backup service SHALL upload each dump to a personal OneDrive through the Microsoft Graph API using a delegated refresh token, SHALL target the configured folder and replace an existing file of the same name, and SHALL keep the local copy when the upload fails.

#### Scenario: Dump is uploaded
- **WHEN** a dump completes and OneDrive is reachable
- **THEN** the dump is uploaded to the configured OneDrive folder, replacing any file of the same name

#### Scenario: Upload failure keeps the local copy
- **WHEN** the upload fails
- **THEN** the local dump is kept, the old dumps are not deleted and the failure is reported

### Requirement: The outcome of every backup is reported by email

The backup service SHALL send an email through Brevo to the recipient (default `matthias.graf@gutschi.site`) when a run fails, naming the error, and when a run succeeds, naming the dump and its size, unless the success mail is switched off. API key, sender, recipient and switch come from the environment. A mail that cannot be sent SHALL NOT change the backup's outcome.

#### Scenario: A failed backup sends a failure mail
- **WHEN** a backup run fails (dump or upload)
- **THEN** a failure mail with the error is sent to the configured recipient

#### Scenario: A successful backup sends a success mail
- **WHEN** a backup run succeeds and the success mail is not switched off
- **THEN** a success mail naming the dump and its size is sent to the configured recipient

#### Scenario: The success mail can be switched off
- **WHEN** the success mail is switched off by configuration and a backup run succeeds
- **THEN** no mail is sent, while a failing run still sends its failure mail

#### Scenario: A mail that cannot be sent does not affect the backup
- **WHEN** Brevo rejects a mail or is unreachable
- **THEN** the problem is logged, the backup keeps its own outcome and the schedule continues

#### Scenario: Missing mail configuration stops the service
- **WHEN** the Brevo API key or the sender address is missing outside development
- **THEN** the service fails at start-up and names the missing setting

#### Scenario: Development never sends mail
- **WHEN** the service runs in development
- **THEN** no mail is sent to Brevo

## ADDED Requirements

### Requirement: A rotated OneDrive refresh token is logged

When Microsoft issues a new refresh token during an upload, the backup service SHALL log it so the operator can replace the configured token, and SHALL otherwise continue with the upload.

#### Scenario: New token is logged
- **WHEN** the token response contains a new refresh token
- **THEN** the service logs a message with the new token and continues the upload

#### Scenario: Token request fails
- **WHEN** Microsoft refuses the token request
- **THEN** the run fails with the response status and the failure is reported

## REMOVED Requirements

### Requirement: The backup is built, checked and published like the other services

**Reason**: Describes build, lint and image publishing, which is pipeline behaviour (.github/workflows/ci.yml, pull-request.yml) and not behaviour of the backup service.

**Migration**: Covered by infrastructure/pipeline (image build and publish per service); the shared lint configuration by infrastructure/dev-process.
