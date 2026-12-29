# Proposal

## Why

The VoidAuth setup has problems in operation: opencode sits behind two logins, the post-logout URL settings are invalid lists, and signing in on `www.gutschi.site` fails with `invalid_client_metadata: invalid client_secret value`.

## What Changes

- A web sign-in with an account that has no e-mail address shows "Access Not Allowed", like a missing group `web`, instead of "Authentication Failed".
- **BREAKING** `dev.gutschi.site:8444` is no longer gated by VoidAuth. opencode's own basic auth (user `opencode`) is the only login; nginx does not ask `auth.gutschi.site` for this port.
- **BREAKING** `.env` needs a new variable `OPENCODE_PASSWORD`. It must be set on the server before the deployment.
- The development machine runs opencode as its background service (`opencode serve --service`, which `opencode service start` runs in the background), with hostname, port and password set by `opencode service set`.
- `OIDC_web_CLIENT_POST_LOGOUT_URLS` and `OIDC_wichteln_CLIENT_POST_LOGOUT_URLS` are removed: neither application calls the VoidAuth logout.
- Sign-in error: the manual states that OIDC client secrets must be printable ASCII, how to generate and check them, and how to apply a new one. The fix itself is a change to the server's `.env`, which is not in the repository.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `infrastructure/reverse-proxy`: opencode on port 8444 is forwarded without VoidAuth.
- `web`: a sign-in without an e-mail address is shown as not allowed.
- `dev-machine`: the opencode web server requires the configured password.
- `infrastructure/deployment`: the opencode password comes from `.env`.

## Impact

- `infrastructure/`: `nginx/nginx.conf`, `docker-compose.yml`, `env.example`, `manual.md`, `README.md`
- `services/dev-machine/`: `supervisord.conf`, `Dockerfile`, `README.md`
- Server: set `OPENCODE_PASSWORD`, replace the invalid client secret, delete the ProxyAuth domain `dev.gutschi.site:8444/*`.
- `services/web/app/shared/auth/`: `claims.ts` and its tests
