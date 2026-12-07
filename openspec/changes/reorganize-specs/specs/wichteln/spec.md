## RENAMED Requirements

- FROM: `### Requirement: The administrator sees progress, never wish contents`
- TO: `### Requirement: Group managers see progress, never wish contents`

## MODIFIED Requirements

### Requirement: Administrators manage groups through invite links

The app SHALL authenticate the administrator with the configured administrator credentials and SHALL let the administrator create a group from a group name alone, copy the group's invite link, remove participants while the group is in the wish phase and delete groups.

#### Scenario: Administrator signs in

- **WHEN** the administrator submits the configured administrator name and password on the start page
- **THEN** the app opens the administrator area and keeps the administrator signed in

#### Scenario: Group is created with an invite link

- **WHEN** the administrator submits a group name
- **THEN** the group is created in the wish phase with no participants, and the administrator sees an invite link for the group that can be copied in one action

#### Scenario: Group without a name is rejected

- **WHEN** the administrator submits an empty group name
- **THEN** the app reports the problem and creates nothing

#### Scenario: Participants are removed only during the wish phase

- **WHEN** the administrator removes a participant in the wish phase
- **THEN** the participant's membership and their wish in that group are removed, and their account and memberships in other groups stay unchanged
- **WHEN** the administrator tries the same in the selection phase
- **THEN** the change is refused

#### Scenario: Password is reset

- **WHEN** the administrator resets a participant's password, which is offered only on the account list and not on a group page
- **THEN** the app replaces the password of the participant's account with a newly generated one, shows the new password to the administrator once, marks the account as having to change its password, and the previous password no longer signs in to any group

#### Scenario: Deleting a group removes its data

- **WHEN** the administrator deletes a group
- **THEN** the group, its memberships, their wishes and their selections are removed, its invite link stops working, and the participants' accounts and other groups stay unchanged

### Requirement: Participants sign in with one account for all their groups

The app SHALL authenticate a participant by account name (ignoring case) and password, both on the start page and on any group's invite page, and SHALL issue a signed session cookie for the account that ends on logout or after 60 days. The session SHALL give access only to groups the account is a member of.

#### Scenario: Sign-in on the start page

- **WHEN** a visitor submits on the start page a name and password that match an account
- **THEN** the app signs them in and continues as described for the group overview

#### Scenario: Sign-in on an invite page

- **WHEN** a visitor submits on a group's invite page a name and password that match an account
- **THEN** the app signs them in and continues as described for joining through an invite link

#### Scenario: Name is matched ignoring case

- **WHEN** a visitor signs in with the name of an account in a different letter case and the correct password
- **THEN** the app signs them in to that account

#### Scenario: Invalid credentials

- **WHEN** a visitor submits a name or password that matches no account and is not the administrator's
- **THEN** the app reports a failed sign-in and issues no session

#### Scenario: Altered session cookie

- **WHEN** a request carries a session cookie that was changed or not signed with the app's session secret
- **THEN** the app treats the visitor as signed out

#### Scenario: Logout ends the session

- **WHEN** a signed-in participant or the administrator logs out
- **THEN** the session cookie is removed and the start page asks for a sign-in again

#### Scenario: Group outside the account is not reachable

- **WHEN** a signed-in participant opens the page of a group their account is not a member of
- **THEN** the app shows no data of that group and returns them to their group overview

#### Scenario: Removed participant loses access to that group only

- **WHEN** a signed-in participant has been removed from a group
- **THEN** the app no longer opens that group for them, and their other groups stay reachable

### Requirement: Group managers see progress, never wish contents

The app SHALL show the administrator and the owner of a group, per group, only the participant names and whether each participant has submitted a wish or made a selection, and SHALL NOT show wish titles, wish descriptions or participant passwords.

#### Scenario: Progress is shown without wishes

- **WHEN** the administrator or the owner opens a group's management page
- **THEN** the app shows each participant and whether their wish or selection is done, and shows no wish text and no password

### Requirement: Wishes are collected during the wish phase

The app SHALL let a participant submit and change a wish consisting of a title (up to 120 characters) and a description (up to 2000 characters) until the selection phase starts, and SHALL reject empty wishes or text over these limits.

#### Scenario: Wish is saved

- **WHEN** a participant submits a title and a description within the limits
- **THEN** the app stores the wish and confirms it

#### Scenario: Wish can be changed before selection

- **WHEN** a participant changes a wish while the group is still in the wish phase
- **THEN** the app replaces the stored wish

#### Scenario: Wish is rejected

- **WHEN** the title or description is empty or exceeds its length limit
- **THEN** the app reports the problem and keeps the previous wish

#### Scenario: Wishes are frozen once selection starts

- **WHEN** a participant submits or changes a wish after the selection phase has started
- **THEN** the app refuses the change

### Requirement: State is persisted in PostgreSQL

The app SHALL store every account, group, membership, wish and selection in its PostgreSQL database, SHALL apply its pending schema migrations before it serves the first request that needs the database, and SHALL require no filesystem writes for application state or secrets.

#### Scenario: State survives a redeploy

- **WHEN** the service's container is re-created or redeployed
- **THEN** all accounts, groups, memberships, wishes and selections are still available

#### Scenario: Schema is up to date at startup

- **WHEN** the service first accesses an empty or older database, which the health check at start-up already does
- **THEN** it applies the pending migrations before answering

#### Scenario: Concurrent writes stay consistent

- **WHEN** two participants change their wishes or choose a wish at the same time
- **THEN** the app applies the changes without losing one of them and without assigning the same wish twice

### Requirement: The app fails closed on missing configuration

The app SHALL require an administrator user name, an administrator password, a session secret and a database connection from the environment and SHALL NOT start serving with a default or missing value. Its health check SHALL report the failure.

#### Scenario: Missing configuration blocks the service

- **WHEN** the administrator user name or password, the session secret or the database connection is missing or empty
- **THEN** every page and action answers 503 "Service unavailable", and the health check answers 503

#### Scenario: Health check reports a working app

- **WHEN** the configuration is complete and the database answers
- **THEN** the health check answers 200 with status ok

#### Scenario: Configuration comes from the environment

- **WHEN** the service runs
- **THEN** the administrator credentials, the session secret and the database connection are read from its environment, not from files it created

### Requirement: Owners manage their groups

The app SHALL let the owner of a group open its management page and, for that group only, copy the invite link, remove participants during the wish phase, start the selection phase and delete the group, with the same rules and effects as for the administrator. Resetting passwords stays reserved to the administrator.

#### Scenario: Owner opens the management page

- **WHEN** the owner opens the management page of a group they own
- **THEN** the app shows the group name, phase, invite link, each participant with whether their wish or selection is done, and the actions to remove participants, start the selection phase and delete the group

#### Scenario: Owner manages the group like the administrator

- **WHEN** the owner removes a participant in the wish phase, starts the selection phase, or deletes the group
- **THEN** the app applies the same rules and results as for the administrator, including refusing removal in the selection phase and refusing to start without at least two participants who all have a wish

#### Scenario: Owner cannot reset passwords

- **WHEN** an owner looks at the management page or triggers a password reset
- **THEN** the app offers no password reset and resets no password

#### Scenario: Other groups are not reachable

- **WHEN** a participant opens the management page of a group they do not own, or triggers a management action for it
- **THEN** the app shows no data of that group, performs nothing and returns them to their group overview

#### Scenario: Owner is subject to a forced password change

- **WHEN** an owner who must change their password opens a management page or triggers a management action
- **THEN** the app performs nothing and sends them to the change-password page

## ADDED Requirements

### Requirement: Invite links are readable and hard to guess

The app SHALL give every group an invite link made of a readable lowercase ASCII form of the group name and a random suffix, so that the link cannot be guessed from the name and stays unchanged for the life of the group.

#### Scenario: Link contains the group name

- **WHEN** a group named "Team Weihnachten 2026" is created
- **THEN** its invite link starts with "team-weihnachten-2026-" followed by a random suffix

#### Scenario: Name without usable characters

- **WHEN** a group name contains no letters or digits
- **THEN** the invite link starts with "gruppe-" followed by a random suffix

#### Scenario: Same name, different links

- **WHEN** two groups are created with the same name
- **THEN** their invite links differ

### Requirement: Sign-in continuation never leaves the app

The app SHALL, after a forced password change, continue only to the start page, an invite page, a group page or a group management page, and SHALL send the participant to the start page for any other target.

#### Scenario: Continue to an allowed page

- **WHEN** a participant completes a forced password change that was triggered from a group page, a management page or an invite page
- **THEN** the app continues to that page

#### Scenario: Foreign target is ignored

- **WHEN** the continuation target is an external address or any path other than the allowed pages
- **THEN** the app continues to the start page

### Requirement: Schema migrations are applied once, in order and unchanged

The app SHALL apply each migration of its own migration folder exactly once and in file order, even when several instances start at the same time, and SHALL refuse to serve if an applied migration has been edited or an earlier migration is missing from the history.

#### Scenario: Pending migrations run once

- **WHEN** the service starts against a database where some migrations have run
- **THEN** only the missing migrations are applied, once each, in file order

#### Scenario: Edited migration is refused

- **WHEN** a migration that has already been applied differs from the recorded version
- **THEN** the app fails to initialise the database and reports the changed migration

#### Scenario: Parallel instances

- **WHEN** two instances start against the same database at the same time
- **THEN** the migrations are applied by one at a time and none runs twice

## REMOVED Requirements

### Requirement: Existing groups are preserved without an owner

**Reason**: One-off statement about the already applied ownership migration (db/004_group_owner.sql); the standing behaviour (a group without an owner is managed by the administrator) is covered by "The administrator assigns group owners".

**Migration**: None. The scenario "Group without an owner is managed by the administrator" is covered by the clearing-the-owner scenario of "The administrator assigns group owners".
