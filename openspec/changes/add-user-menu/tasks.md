# Tasks

## 1. Sign-out and refused identity

- [x] 1.1 Add `refusedUser` to the session: set it when the callback refuses access, clear it in the sign-in start and in logout; verify with unit tests that it is stored for a missing e-mail and a missing group and never sets `userInfo`
- [x] 1.2 Make `/shared/auth/logout` redirect to VoidAuth's end-session endpoint as in design.md (https: with post-logout address, otherwise without; error page on failure); verify with unit tests of the built address for both cases
- [x] 1.3 Add `OIDC_web_CLIENT_POST_LOGOUT_URLS` to `infrastructure/docker-compose.yml`; verify the value passes VoidAuth 1.19.7's redirect validation and matches the `www` and `dev` logged-out addresses

## 2. User menu

- [x] 2.1 Add an `account` icon and the `UserMenu` component with CSS module and stories; verify with story interaction tests for open, close (toggle, Escape, outside, navigation), both link targets and a long name
- [x] 2.2 Use `UserMenu` in both header variants and pass name and settings address from the root layout, including the refused name and the "Account" fallback on `/shared/auth/error`; verify with header stories for session, refused, failed and logged-out, desktop and mobile
- [x] 2.3 Describe sign-out, the refused identity and the post-logout address in `services/web/README.md`; verify it matches the implementation

## 3. Admin access by group

- [x] 3.1 Report `web_admin` membership from `userFromClaims` and grant `admin` from it in the callback; verify with unit tests with and without the group
- [x] 3.2 Remove `ADMIN_EMAIL` from `config.ts`, `infrastructure/env.example` and `services/web/README.md` and describe the group there; verify `git grep ADMIN_EMAIL -- . ':!openspec'` finds nothing
- [x] 3.3 Add `web_admin` to the groups in `infrastructure/manual.md`; verify the list matches the `infrastructure/app` spec

## 4. Integration

- [x] 4.1 Run `pnpm lint`, `pnpm test` and `pnpm build`; verify all pass

## Workflow follow-up

- Create the group `web_admin` in VoidAuth, add the administrator (who stays in `web`) and sign in again; the admin application must be offered.
- After the merge and deploy, check on `www` and `dev`: menu on the 404 page, "Settings" opens the account page, "Logout" asks at VoidAuth and returns to "Logged Out", and signing in again asks for credentials.
