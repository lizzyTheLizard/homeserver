# Design

## Context

Findings from VoidAuth 1.19.5, oidc-provider 9.13 and opencode 2.6.7:

- **Sign-in error.** The provider rejects a `client_secret` containing any character outside printable ASCII (0x20-0x7E) with exactly the reported message (reproduced with `ü`, `§` and a tab; `$`, quotes and spaces inside are accepted). VoidAuth only trims the ends of a declared secret and passes it on. So `WEB_OIDC_CLIENT_SECRET` in the server's `.env` almost certainly contains such a character. The server's `.env` was not inspected.
- **Post-logout URLs.** VoidAuth reads the whole value of `CLIENT_POST_LOGOUT_URLS` as one URL (only redirect URLs are split at commas). Neither the web application nor Wichteln calls VoidAuth's logout endpoint, so the settings have no effect.
- **opencode service.** `service start` starts a detached server and returns. It ignores `OPENCODE_SERVER_PASSWORD` from the environment and generates a password if none is set. The settings are stored in `~/.config/opencode/service.json`. The API answers 401 without the password; the static web page is served without it.

## Goals / Non-Goals

**Goals:** one login for opencode; opencode supervised as before; no invalid or unused configuration.

**Non-Goals:** logout at VoidAuth from the applications;  changes to the other protected tools; changes to the pages VoidAuth shows.

## Decisions

### Port 8444 without ProxyAuth

Remove `auth-location.conf` and `proxy-auth.conf` from the 8444 server block and keep `proxy.conf`. The `Authorization` header reaches opencode unchanged.

### The service in the foreground

`opencode service start` detaches and returns, but supervisord needs a foreground process. supervisord therefore runs `opencode serve --service`, the command `service start` itself launches, after `opencode service set` for `hostname` (`0.0.0.0`), `port` (`4096`) and `password`. Hostname and port have to be set, the defaults are `127.0.0.1` and `49374`. With an empty `OPENCODE_PASSWORD` opencode generates a random password, so no check is needed. The variable stays in the environment: other shells of the machine see it anyway.

Alternative: a script that runs `service start` and polls `service status`. Rejected, it is more code and supervises the server only indirectly. `--service` has no description in the help, so an update of opencode could change it.

### Variable name

Compose passes `OPENCODE_PASSWORD` from `.env` to the dev-machine under the same name. `OPENCODE_PASSWORD` is new: the current `main` has no opencode password (`DEV_PASSWORD` was removed with VoidAuth).

### No post-logout URLs

Remove both settings. Alternative: one production URL per client. Rejected, nothing would use it; it can be added together with a logout at VoidAuth.

### Client secret

Documentation only. Generate with `openssl rand -hex 32`, then `docker compose up -d --force-recreate auth applicationprod` (or `wichteln`). Development uses the same secret, so `services/.env` must be updated too. A check in code is not possible where the error occurs (VoidAuth is a published image).

### Missing e-mail is "not allowed"

`userFromClaims` throws `AccessNotAllowedError` for a missing e-mail claim too; the callback already turns it into `/shared/auth/error?reason=forbidden`. The error takes its message as argument so the log still names the cause. The page text stays the same for both cases.

A user without the group `web` who is not a VoidAuth administrator is normally stopped earlier by VoidAuth, which shows its own forbidden page. That stays.

## Risks / Trade-offs

- [The opencode password is the only protection of a public shell-capable tool, without rate limiting] → Use a long random password; the manual says so.
- [The password is on the command line of `service set` for a moment and stored in `service.json`] → Both are inside the single-user development machine.
- [Someone runs `opencode service stop` or `restart` by hand] → The server process exits and supervisord starts it again.
- [The new password is missing on the server] → opencode runs with a random password; setting the variable and re-creating the machine fixes it.

## Migration Plan

1. Before the merge, set `OPENCODE_PASSWORD` in the server's `.env` and replace invalid client secrets.
2. Deploy (CI recreates the stack).
3. Delete the ProxyAuth domain `dev.gutschi.site:8444/*` in the VoidAuth admin UI.
4. Rollback: revert the commit and add the ProxyAuth domain again.
