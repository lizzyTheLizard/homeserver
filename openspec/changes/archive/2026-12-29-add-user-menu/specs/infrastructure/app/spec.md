# Spec Delta

## ADDED Requirements

### Requirement: The web client may return to the application after sign-out

The declared client `web` SHALL allow VoidAuth to return the browser, after a sign-out, to the logged-out page of the production and of the development application.

#### Scenario: Sign-out returns to the application

- **WHEN** a user of the production or development application confirms the sign-out at VoidAuth
- **THEN** the browser returns to that application's logged-out page

## MODIFIED Requirements

### Requirement: Group membership is managed by administrators in VoidAuth

The groups `admin`, `dev`, `web`, `web_admin` and `wichteln-admin` SHALL be assigned to users only by a VoidAuth administrator.

#### Scenario: A user cannot grant themselves a group

- **WHEN** a user registers or edits their own profile
- **THEN** their groups do not change
