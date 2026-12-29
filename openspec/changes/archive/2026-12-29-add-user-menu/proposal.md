# Proposal

## Why

A signed-in identity without access to the web application has no way out: the "Access Not Allowed" page offers no logout, and because "Logout" only ends the application's own session, the next sign-in silently reuses the same VoidAuth account. There is also no way from the application to the account management. And the admin application is granted by the e-mail address in `ADMIN_EMAIL`, while all other access is managed with groups in VoidAuth.

## What Changes

- The header's "Logout" link is replaced on every page by a user menu: the user's name with an account symbol, opening a dropdown with "Settings" and "Logout".
- "Settings" opens the account management on the identity provider (`https://auth.gutschi.site`).
- The menu is also shown on "Access Not Allowed" (with the refused account's name) and "Authentication Failed", not only for a session.
- "Logout" ends the application session **and** the VoidAuth session. VoidAuth asks the user to confirm, then returns to the application's "Logged Out" page. This also ends the single sign-on for the other tools behind VoidAuth.
- The VoidAuth client `web` gets a post-logout address.
- **BREAKING** The admin application is granted to members of the VoidAuth group `web_admin` (in addition to `web`, which signing in still requires). `ADMIN_EMAIL` is removed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web`: sign-out also ends the identity provider session; a user menu with "Settings" and "Logout" is offered, including on the refused and failed sign-in pages; the admin application is granted by the group `web_admin`.
- `infrastructure/app`: the client `web` is declared with a post-logout address for the production and development application; `web_admin` is one of the groups assigned by a VoidAuth administrator.

## Impact

- `services/web`: header (new user menu component and account icon), root layout, `app/shared/auth/` (session, callback, logout), README.
- `infrastructure/docker-compose.yml`: `OIDC_web_CLIENT_POST_LOGOUT_URLS`. The `auth` service must be deployed with it before logout works, also for development, which uses the production VoidAuth.
- `ADMIN_EMAIL` leaves the web configuration, `infrastructure/env.example` and the README; `infrastructure/manual.md` lists the new group.
- The group `web_admin` must be created and assigned in VoidAuth, or nobody has the admin application.
- Wichteln is not changed.
