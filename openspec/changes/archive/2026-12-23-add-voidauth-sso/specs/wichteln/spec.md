# Spec Delta

## MODIFIED Requirements

### Requirement: Administrators sign in and manage all groups

The app SHALL treat a signed-in user who is a member of the group `wichteln-admin` as administrator and SHALL let the administrator create a group from a group name alone, copy a group's invite link, remove participants in the wish phase, start the selection phase and delete groups.

#### Scenario: Administrator signs in

- **WHEN** a member of the group `wichteln-admin` signs in
- **THEN** the app opens the administrator area and keeps the administrator signed in

#### Scenario: Group is created with an invite link

- **WHEN** the administrator submits a group name
- **THEN** the group is created in the wish phase with no participants, and the administrator sees the invite link of the group

#### Scenario: Group without a name is rejected

- **WHEN** the administrator submits an empty group name
- **THEN** the app reports the problem and creates nothing

#### Scenario: Participants are removed during the wish phase

- **WHEN** the administrator removes a participant in the wish phase
- **THEN** the participant's membership and their wish in that group are removed, and their account and memberships in other groups stay unchanged

#### Scenario: Removal is refused in the selection phase

- **WHEN** the administrator removes a participant in the selection phase
- **THEN** the change is refused

#### Scenario: Deleting a group removes its data

- **WHEN** the administrator deletes a group
- **THEN** the group, its memberships, their wishes and their selections are removed, its invite link stops working, and the participants' accounts and other groups stay unchanged

#### Scenario: A user outside the group is no administrator

- **WHEN** a signed-in user who is not in the group `wichteln-admin` opens the administrator area
- **THEN** the app shows no administrator data and sends them to the start page

## REMOVED Requirements

### Requirement: Administrators reset the password of any account

**Reason**: Passwords are managed by the identity provider; Wichteln stores none.
**Migration**: Participants reset a forgotten password at the identity provider by mail; the account list moves to its own requirement.

### Requirement: Participants change their own password

**Reason**: Passwords are managed by the identity provider.
**Migration**: Change the password at the identity provider.

### Requirement: A reset password must be changed on the next sign-in

**Reason**: Wichteln no longer resets or stores passwords.
**Migration**: None; a forgotten password is reset by mail at the identity provider.

### Requirement: Participants sign in with one account and reach only their own groups

**Reason**: Name and password sign-in is replaced by the identity provider.
**Migration**: Sign in at VoidAuth.

### Requirement: An invite link adds an account to its group

**Reason**: Registration with a self-chosen password is replaced by registration at the identity provider.
**Migration**: Register at VoidAuth.

## ADDED Requirements

### Requirement: Participants sign in through the identity provider and reach only their own groups

The app SHALL sign a participant in through the identity provider, both from the start page and from any group's invite page, SHALL create or update the participant's account from the username and e-mail address in the token, and SHALL issue a signed session cookie that ends on logout or after 60 days. The session SHALL give access only to groups the account is a member of.

#### Scenario: Sign-in on the start page

- **WHEN** a visitor chooses to sign in on the start page and signs in at the identity provider
- **THEN** the app signs them in and opens their group overview

#### Scenario: Sign-in on an invite page

- **WHEN** a visitor chooses to sign in on a group's invite page and signs in at the identity provider
- **THEN** the app signs them in and continues as described for joining through the invite link

#### Scenario: First sign-in creates the account

- **WHEN** a user signs in for the first time
- **THEN** the app creates an account with their username and e-mail address and no group

#### Scenario: A changed username is taken over

- **WHEN** a user whose username was changed at the identity provider signs in
- **THEN** the app shows the new username on the same account with the same groups

#### Scenario: Failed sign-in

- **WHEN** the sign-in at the identity provider fails or is cancelled, or the token carries no username or e-mail address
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

### Requirement: An invite link adds a signed-in account to its group

The app SHALL add a signed-in account that opens a group's invite link, or signs in from its invite page, to that group during the wish phase and open the group page. An account that is already a member SHALL go straight to the group page. A visitor who is not signed in SHALL be offered to sign in or to register at the identity provider and SHALL return to the invite link afterwards.

#### Scenario: Already a member

- **WHEN** a signed-in participant opens the invite link of a group they belong to
- **THEN** the app opens that group's page

#### Scenario: Joining during the wish phase

- **WHEN** a signed-in participant who is not a member opens a group's invite link, or signs in from its invite page, while the group is in the wish phase
- **THEN** the app adds the account to the group as a participant without a wish and opens the group page

#### Scenario: Joining after selection started

- **WHEN** a signed-in participant who is not a member opens a group's invite link, or signs in from its invite page, after the selection phase has started
- **THEN** the app does not add them, tells them that joining is no longer possible, and offers a link to their group overview

#### Scenario: Invite page offers sign-in and registration

- **WHEN** a visitor who is not signed in opens a valid invite link
- **THEN** the app shows the group name and offers to sign in or to register at the identity provider

#### Scenario: Unknown invite link

- **WHEN** a visitor opens an invite link that matches no group
- **THEN** the app shows a not-found page and offers neither sign-in nor registration

#### Scenario: Registration leads back to the group

- **WHEN** a visitor registers at the identity provider after choosing to register on a group's invite page and then signs in
- **THEN** the app adds the new account to that group as a participant without a wish and opens the group page

#### Scenario: Registration after selection started

- **WHEN** a visitor signs in with a new account from an invite page after the group's selection phase has started
- **THEN** the app creates the account, does not add it to the group and tells them that joining is no longer possible


### Requirement: Administrators see all accounts

The app SHALL show the administrator a list of every account by username and e-mail address, together with the names of the groups each account belongs to, and no wish text.

#### Scenario: Account list shows all accounts

- **WHEN** the administrator opens the account list
- **THEN** the app lists every account by username, ordered by name ignoring case, with its e-mail address (where known) and the names of its groups

#### Scenario: Account without a group is listed

- **WHEN** an account belongs to no group, because it was removed from all its groups, its groups were deleted or it never joined one
- **THEN** the account still appears in the account list, marked as belonging to no group

#### Scenario: Account list is reachable from the administrator area

- **WHEN** the administrator opens the administrator area
- **THEN** the app offers a link to the account list

#### Scenario: Account list is only for the administrator

- **WHEN** a visitor who is not signed in as administrator opens the account list
- **THEN** the app shows no account data

### Requirement: Accounts from before the identity provider cannot be taken over

The app SHALL NOT sign a user in to an account that existed before the identity provider was introduced only because the usernames match.

#### Scenario: Same username as an old account

- **WHEN** a user signs in whose username equals the name of an account from before the identity provider
- **THEN** the app creates a separate account for them and does not give them the old account's groups, wishes or selections
