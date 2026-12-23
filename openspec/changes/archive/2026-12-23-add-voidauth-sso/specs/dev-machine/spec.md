# Spec Delta

## REMOVED Requirements

### Requirement: The opencode web server requires the development password

**Reason**: Access to the opencode web interface is decided by nginx and VoidAuth (group `dev`); there is no development password any more.
**Migration**: Open opencode on port 8444 as a member of the group `dev`; a client without a browser uses its VoidAuth username and password as basic auth.
