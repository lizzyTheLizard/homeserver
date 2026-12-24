# wichteln Specification

## Purpose

An anonymous Secret Santa app: participants register once and sign in with one account for all their groups, submit a wish and choose another participant's wish; the administrator and group owners manage the groups.

## Requirements

### Requirement: Administrators sign in and manage all groups

The app SHALL authenticate the administrator on the start page with the configured administrator name and administrative password and SHALL let the administrator create a group from a group name alone, copy a group's invite link, remove participants in the wish phase, start the selection phase and delete groups.

#### Scenario: Administrator signs in

- **WHEN** the administrator submits the configured administrator name and password on the start page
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

### Requirement: Administrators reset the password of any account

The app SHALL show the administrator a list of every account and SHALL let the administrator reset the password of any listed account there. A generated password is shown only once, right after the reset.

#### Scenario: Account list shows all accounts

- **WHEN** the administrator opens the account list
- **THEN** the app lists every account by name, ordered by name ignoring case, together with the names of the groups the account belongs to, and shows no wish text

#### Scenario: Account without a group is listed

- **WHEN** an account belongs to no group, because it was removed from all its groups or its groups were deleted
- **THEN** the account still appears in the account list, marked as belonging to no group

#### Scenario: Password is reset from the account list

- **WHEN** the administrator resets an account's password from the account list
- **THEN** the app replaces the account's password with a newly generated one, shows the new password to the administrator once, marks the account as having to change its password, and the previous password no longer signs in to any group

#### Scenario: Reset password is shown only once

- **WHEN** the administrator reloads the account list after a password reset
- **THEN** the generated password is no longer shown

#### Scenario: Account list is reachable from the administrator area

- **WHEN** the administrator opens the administrator area
- **THEN** the app offers a link to the account list

#### Scenario: Account list is only for the administrator

- **WHEN** a visitor who is not signed in as administrator opens the account list or triggers a reset from it
- **THEN** the app shows no account data and resets no password

### Requirement: Participants sign in with one account and reach only their own groups

The app SHALL authenticate a participant by account name (ignoring case) and password, both on the start page and on any group's invite page, and SHALL issue a signed session cookie for the account that ends on logout or after 60 days. The session SHALL give access only to groups the account is a member of.

#### Scenario: Sign-in on the start page

- **WHEN** a visitor submits on the start page a name and password that match an account
- **THEN** the app signs them in and opens their group overview

#### Scenario: Sign-in on an invite page

- **WHEN** a visitor submits on a group's invite page a name and password that match an account
- **THEN** the app signs them in and continues as described for joining through the invite link

#### Scenario: Name is matched ignoring case

- **WHEN** a visitor signs in with the name of an account in a different letter case and the correct password
- **THEN** the app signs them in to that account

#### Scenario: Invalid credentials

- **WHEN** a visitor submits a name or password that matches neither an account nor the administrator name and administrative password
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

### Requirement: The start page shows the participant's groups

After sign-in the start page SHALL show the group overview: the groups the participant takes part in, then the groups they own, and a form to create a group.

#### Scenario: Participating groups are listed

- **WHEN** a signed-in participant whose account belongs to one or several groups opens the start page or signs in there
- **THEN** the group overview lists each participating group by name, and choosing a name opens that group's page

#### Scenario: Owned groups

- **WHEN** a signed-in participant who owns groups opens the start page
- **THEN** the app lists the owned groups by name after the participating groups, and choosing a name opens that group's management page

#### Scenario: Owner who participates sees the group twice

- **WHEN** a signed-in participant owns a group and also participates in it
- **THEN** the group appears in the list of participating groups, linking to the group page, and in the list of owned groups, linking to the management page

#### Scenario: No group

- **WHEN** a signed-in participant whose account belongs to no group and owns none opens the start page or signs in there
- **THEN** the group overview shows empty lists and tells them to join a group through an invite link or to create a group

#### Scenario: Create form is always offered

- **WHEN** a signed-in participant opens the start page
- **THEN** the app shows the form to create a group

### Requirement: An invite link adds an account to its group

The app SHALL add a signed-in account that opens a group's invite link, or signs in on its invite page, to that group during the wish phase and open the group page. An account that is already a member SHALL go straight to the group page. The app SHALL also let a visitor of the invite link register an account with a name and a self-chosen password during the wish phase, SHALL add that account to the group, sign them in and open the group page.

#### Scenario: Already a member

- **WHEN** a signed-in participant opens the invite link of a group they belong to
- **THEN** the app opens that group's page

#### Scenario: Joining during the wish phase

- **WHEN** a signed-in participant who is not a member opens a group's invite link, or signs in on its invite page, while the group is in the wish phase
- **THEN** the app adds the account to the group as a participant without a wish and opens the group page

#### Scenario: Joining after selection started

- **WHEN** a signed-in participant who is not a member opens a group's invite link, or signs in on its invite page, after the selection phase has started
- **THEN** the app does not add them, tells them that joining is no longer possible, and offers a link to their group overview

#### Scenario: Invite page offers sign-in and registration

- **WHEN** a visitor who is not signed in opens a valid invite link
- **THEN** the app shows the group name and offers to sign in with an existing account or to register a new one

#### Scenario: Unknown invite link

- **WHEN** a visitor opens an invite link that matches no group
- **THEN** the app shows a not-found page and offers neither sign-in nor registration

#### Scenario: Successful registration

- **WHEN** a visitor registers on a group's invite page with a name no account uses yet and a valid password entered twice identically
- **THEN** the app creates the account, adds it to that group as a participant without a wish, signs them in and opens the group page

#### Scenario: Name already taken

- **WHEN** a visitor registers with a name that an existing account already uses, in any letter case, or that equals the administrator user name
- **THEN** the app reports that the name is taken, suggests signing in instead, and creates no account

#### Scenario: Same name in another group

- **WHEN** a visitor registers on a group's invite page with the name of an account that so far belongs only to a different group
- **THEN** the app refuses the registration as a taken name and creates no second account, and signing in with that account on the invite page adds it to this group instead

#### Scenario: Invalid registration input

- **WHEN** the name is empty or longer than 60 characters, the password is shorter than 8 or longer than 200 characters, or the two password entries differ
- **THEN** the app reports the problem and creates no account

#### Scenario: Registration closes when selection starts

- **WHEN** a visitor tries to register after the group's selection phase has started
- **THEN** the app refuses the registration, creates no account and still offers sign-in to existing participants

### Requirement: Invite links are readable and hard to guess

The app SHALL give every group an invite link made of a readable lowercase ASCII form of the group name and a random suffix, so that the link cannot be guessed from the name and stays unchanged for the life of the group.

#### Scenario: Link contains the group name

- **WHEN** a group named "Team Weihnachten 2026" is created
- **THEN** its invite link starts with "team-weihnachten-2026-" followed by a random suffix

#### Scenario: Name without usable characters

- **WHEN** a group name contains no letters or digits
- **THEN** the invite link starts with "gruppe-" followed by a random suffix

#### Scenario: Invite link stays the same

- **WHEN** a group is renamed or its phase changes
- **THEN** its invite link is unchanged

#### Scenario: Same name, different links

- **WHEN** two groups are created with the same name
- **THEN** their invite links differ

### Requirement: Participants change their own password

The app SHALL let a signed-in participant set a new password for their account by entering it twice, without asking for the current password, with the same length rules as registration.

#### Scenario: Password is changed

- **WHEN** a signed-in participant submits a valid new password entered twice identically
- **THEN** the app stores the new password for the account, confirms the change, and from then on only the new password signs in

#### Scenario: Invalid new password

- **WHEN** the new password is shorter than 8 or longer than 200 characters, or the two entries differ
- **THEN** the app reports the problem and keeps the previous password

### Requirement: A reset password must be changed on the next sign-in

The app SHALL let an account whose password the administrator reset sign in with the generated password, and SHALL then allow nothing but changing the password until the participant has set a new one. After the change the app SHALL continue to the page the sign-in was heading for if it is the start page, an invite page, a group page or a group management page, and otherwise to the start page.

#### Scenario: Sign-in with a reset password

- **WHEN** a participant signs in with the password generated by an administrator reset
- **THEN** the app opens the change-password page instead of a group or the group overview

#### Scenario: Other pages are blocked until the change

- **WHEN** a participant who must change their password opens a group page, a management page, the group overview or an invite link, or submits a wish, a selection, a group name or a management action
- **THEN** the app performs nothing else and sends them to the change-password page

#### Scenario: Change completes the sign-in

- **WHEN** a participant who must change their password sets a valid new password
- **THEN** the account no longer has to change its password, and the app continues to the page the sign-in was heading for

#### Scenario: Foreign continuation target is ignored

- **WHEN** the continuation target of a forced password change is not the start page, an invite page, a group page or a group management page
- **THEN** the app continues to the start page

### Requirement: Group managers see progress of their participants

The app SHALL show the administrator and the owner of a group (the group managers), per group, only the participant names and whether each participant has submitted a wish or made a selection.

#### Scenario: Progress is shown without wishes

- **WHEN** the administrator or the owner opens a group's management page
- **THEN** the app shows each participant and whether their wish or selection is done, and shows no wish text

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

### Requirement: A group manager starts the selection phase

The app SHALL let a group manager start the selection phase of their group. It SHALL start the phase only when the group has at least two participants and every participant has submitted a wish, and SHALL keep the phase unchanged otherwise.

#### Scenario: Selection starts when every wish exists

- **WHEN** a group manager starts the selection phase and every participant of a group with at least two participants has a wish
- **THEN** the group moves to the selection phase and wishes become read-only

#### Scenario: Selection cannot start early

- **WHEN** a participant has no wish or the group has fewer than two participants
- **THEN** the app refuses to start the selection phase and reports what is missing

### Requirement: Selection never leaves a participant with their own wish

The selection phase SHALL offer a participant only wishes that are not their own, not already chosen, and whose choice still lets every remaining participant receive someone else's wish; a selection SHALL be final.

#### Scenario: Only safe wishes are offered

- **WHEN** a participant opens the selection page
- **THEN** the app offers only wishes that keep a complete assignment of foreign wishes possible

#### Scenario: Own wish is never offered

- **WHEN** a participant opens the selection page
- **THEN** their own wish does not appear

#### Scenario: Selection is final

- **WHEN** a participant chooses an offered wish
- **THEN** the app records the choice, shows the chosen wish, and refuses any further choice

#### Scenario: Stale or duplicated choice is refused

- **WHEN** a participant chooses a wish that another participant already chose or that is no longer safe to choose
- **THEN** the app refuses the choice and asks them to pick again

#### Scenario: No wish is selectable

- **WHEN** no wish is currently selectable for a participant
- **THEN** the app tells them to contact the administrator instead of offering a wish

### Requirement: Wishes are anonymous to participants

The selection page SHALL show each wish by title and description only, with no indication of the participant it belongs to.

#### Scenario: Owner is not shown

- **WHEN** a participant views the selectable wishes
- **THEN** no participant name or other owner identifier is shown next to a wish

### Requirement: Concurrent changes stay consistent

The app SHALL apply concurrent changes by different participants without losing any of them.

#### Scenario: Concurrent writes stay consistent

- **WHEN** two participants change their wishes or choose a wish at the same time
- **THEN** the final state contains both changes

### Requirement: Participants create groups and own them

The app SHALL let every signed-in participant create a group from a group name alone on the start page. The creating account SHALL become the group's owner. A group SHALL have at most one owner, and a group MAY have none.

#### Scenario: Participant creates a group

- **WHEN** a signed-in participant submits a group name on the start page
- **THEN** the group is created in the wish phase with no participants, the account is its owner, and the app opens the group's management page showing its invite link

#### Scenario: Group without a name is rejected

- **WHEN** a signed-in participant submits an empty group name
- **THEN** the app reports the problem and creates nothing

#### Scenario: Owner is not a participant by default

- **WHEN** a participant creates a group
- **THEN** the owner is not a participant of it until they add themselves

### Requirement: Owners manage their own groups

The app SHALL let the owner of a group open its management page and, for that group only, copy the invite link, remove participants during the wish phase, start the selection phase and delete the group.

#### Scenario: Owner starts the selection phase

- **WHEN** the owner starts the selection phase of a group they own and the start conditions are met
- **THEN** the group moves to the selection phase

#### Scenario: Owner opens the management page

- **WHEN** the owner opens the management page of a group they own
- **THEN** the app shows the group name, phase, invite link, each participant with whether their wish or selection is done, and the actions to remove participants, start the selection phase and delete the group

#### Scenario: Owner removes a participant in the wish phase

- **WHEN** the owner removes a participant of their group in the wish phase
- **THEN** the participant's membership and wish in that group are removed

#### Scenario: Owner deletes the group

- **WHEN** the owner deletes a group they own
- **THEN** the group, its memberships, wishes and selections are removed and its invite link stops working

#### Scenario: Other groups are not reachable

- **WHEN** a participant opens the management page of a group they do not own, or triggers a management action for it
- **THEN** the app shows no data of that group, performs nothing and returns them to their group overview

### Requirement: Owners can join and leave their own group

The app SHALL let the owner of a group add their own account to the group as a participant and remove it again from the management page, during the wish phase only. Doing so SHALL NOT change the ownership.

#### Scenario: Owner adds themselves

- **WHEN** the owner chooses to participate on the management page during the wish phase
- **THEN** the account becomes a participant without a wish

#### Scenario: Owner removes themselves

- **WHEN** the owner who participates chooses to leave on the management page during the wish phase
- **THEN** the participation and the owner's wish in that group are removed, the account and its other groups stay unchanged, and the owner still owns the group

#### Scenario: Selection phase freezes participation

- **WHEN** the owner tries to add or remove themselves as a participant after the selection phase has started
- **THEN** the change is refused

### Requirement: The management page explains how a group works

The management page of a group SHALL show a short explanation of the two phases, how to add participants and how to remove them, for the group managers.

#### Scenario: Explanation is shown

- **WHEN** the administrator or the owner opens a group's management page
- **THEN** the page explains the two phases, how participants are added and how they are removed

### Requirement: The administrator assigns group owners

The app SHALL let the administrator assign any existing account as the owner of any group, replace the owner, and clear the owner, from the group's management page. Assigning an owner SHALL NOT change participants, wishes or selections.

#### Scenario: Administrator assigns an owner

- **WHEN** the administrator chooses an account as owner of a group, including a group without an owner
- **THEN** that account becomes the owner, sees the group in their list of owned groups and can manage it, and the previous owner, if any, no longer can

#### Scenario: Administrator clears the owner

- **WHEN** the administrator removes the owner of a group
- **THEN** the group has no owner and only the administrator manages it

#### Scenario: Group list shows the owner

- **WHEN** the administrator opens the group list or a group's management page
- **THEN** the app shows each group's owner by account name, or marks the group as without an owner

#### Scenario: Owner assignment is only for the administrator

- **WHEN** a visitor who is not signed in as administrator, including the group's owner, triggers the assignment of an owner
- **THEN** the app changes no owner

### Requirement: Participants keep seeing their own wish in the selection phase

The group page SHALL show a participant their own wish, read-only with title and description, for as long as the group is in the selection phase, regardless of whether they have already chosen a wish. The own wish SHALL be shown separately from the selectable wishes.

#### Scenario: Own wish is shown before choosing

- **WHEN** a participant who has not yet chosen a wish opens the group page in the selection phase
- **THEN** the page shows their own wish with title and description, read-only, apart from the list of selectable wishes

#### Scenario: Own wish is shown after choosing

- **WHEN** a participant who has chosen a wish opens the group page in the selection phase
- **THEN** the page shows both the wish they chose and their own wish, read-only

#### Scenario: Own wish cannot be changed

- **WHEN** a participant views their own wish in the selection phase
- **THEN** the page offers no way to edit it

#### Scenario: Own wish is private to its author

- **WHEN** another participant opens the group page in the selection phase
- **THEN** that participant sees the wish only through the selection rules, without any indication of its author
