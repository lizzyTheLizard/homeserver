# Design

## Context

See proposal.md - Why.

- The header is rendered by the root layout, so it is already on every error page; it only lacks a user when there is no session.
- A refused sign-in creates no session, so the application currently knows no name there.
- VoidAuth (1.19.7) offers OIDC RP-initiated logout. It always shows its own confirmation question, and without a post-logout address it then goes to `DEFAULT_REDIRECT`.
- It reads `CLIENT_POST_LOGOUT_URLS` as one URL, which may contain wildcards.
- Its account page is the root of its origin.
- `getApplications` grants `admin` by comparing the e-mail with `ADMIN_EMAIL`; the `groups` claim is already requested and read at sign-in.

## Goals / Non-Goals

**Goals:** one menu for session, refused and failed states; logout that really allows switching accounts; admin access managed like all other access, by group.

**Non-Goals:** VoidAuth's own pages. A user without the group `web` is normally stopped there ("Access Forbidden") and never reaches the application. Wichteln; back-channel logout.

## Decisions

### Logout goes through VoidAuth

`/shared/auth/logout` clears the application cookie first, then redirects to the discovered end-session endpoint with `client_id` and `post_logout_redirect_uri=${APP_URL}/shared/auth/out`. Clearing first means the application is signed out even if VoidAuth is not reachable. No ID token is stored as hint; it would only grow the cookie and VoidAuth asks for confirmation anyway.

### One wildcard post-logout address

`OIDC_web_CLIENT_POST_LOGOUT_URLS: https://*.gutschi.site/shared/auth/out` covers `www` and `dev`. When `APP_URL` is not https (localhost), no address is sent and VoidAuth goes to its default, instead of rejecting the logout. Alternative: no address at all; rejected, the "Logged Out" page would be lost.

### Refused identity in the cookie

The session gets a separate field `refusedUser: { name }`, set when the callback throws `AccessNotAllowedError` and cleared by the next sign-in start and by logout. The proxy and pages only look at `userInfo`, so it grants nothing. The name is the usual claim order, else the e-mail address, else "Account". Alternative: name in the error page's URL; rejected, anyone could craft it.

For "Authentication Failed" no identity is known: the header shows the menu with "Account" on `/shared/auth/error`.

### Admin access from the group

`userFromClaims` also reports whether `groups` contains `web_admin`, and the callback grants `admin` from that. `ADMIN_EMAIL` is removed without a fallback: two sources would keep the old one in use. `web_admin` is separate from VoidAuth's `admin` group, which gates the log and database viewers.

### Menu component

A client component `UserMenu` (own file and CSS module) used by both header variants, replacing the duplicated desktop and mobile logout links. It is a button with `aria-expanded` and a list of plain `<a>` links (no `Link`, so logout is never prefetched). Long names are truncated. The settings address is the origin of the configured issuer, passed from the layout, so no new variable is needed.

## Risks / Trade-offs

- [`web_admin` missing after the deploy] → nobody has the admin application; create and assign the group (before the deploy is fine), then sign in again.
- [Sessions from before the deploy, or after removing the group] → admin access stays until the session ends, at most a week; signing out ends it.
- [Logout also ends the single sign-on for tools behind VoidAuth] → wanted; VoidAuth asks first.
- [User declines VoidAuth's confirmation] → only the application is signed out; the next visit signs in silently.
- [VoidAuth session already expired] → the user may end on VoidAuth's sign-in page instead of "Logged Out"; they are signed out either way.
- [Application deployed before the `auth` setting] → VoidAuth rejects the logout address. Both deploy from `main`; check logout after the deploy. On the development machine logout can only be verified after the merge.
