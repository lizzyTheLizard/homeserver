# Spec Delta

## ADDED Requirements

### Requirement: A sign-in without an e-mail address is refused as not allowed

The application SHALL NOT create a session for an account without an e-mail address and SHALL show that access is not allowed, not that authentication failed.

#### Scenario: An account without an e-mail address signs in

- **WHEN** a user whose account has no e-mail address completes the sign-in
- **THEN** no session is created and the browser shows "Access Not Allowed"
