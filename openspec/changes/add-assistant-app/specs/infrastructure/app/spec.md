# Spec Delta

## MODIFIED Requirements

### Requirement: Group membership is managed by administrators in VoidAuth

The groups `admin`, `dev`, `web`, `web_admin`, `web_assistant` and `wichteln-admin` SHALL be assigned to users only by a VoidAuth administrator.

#### Scenario: A user cannot grant themselves a group

- **WHEN** a user registers or edits their own profile
- **THEN** their groups do not change
