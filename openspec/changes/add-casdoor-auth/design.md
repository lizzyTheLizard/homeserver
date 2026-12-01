# Design

## Context

The stack (see `openspec/specs/infrastructure/spec.md`) already publishes `wichteln.gutschi.site` the same way: bind9 A record, own certbot lineage, port-80 redirect block, 443 block proxying to a service on the shared network, and a service sharing `postgresprod` under a table prefix. Casdoor (`casbin/casdoor`, HTTP on port 8000) is configured through `app.conf` keys, each of which can be overridden by an environment variable of the same name (`driverName`, `dataSourceName`, `dbName`, `tableNamePrefix`, `origin`, `runmode`).

## Goals / Non-Goals

**Goals:**
- Casdoor reachable at `https://auth.gutschi.site`, with its data in `postgresprod` under the `auth_` prefix.
- Follow the Wichteln pattern so the setup stays uniform.

**Non-Goals:**
- Configuring Casdoor organizations, applications or connecting existing services (web, wichteln) to it as SSO.
- Replacing the Azure AD login of the web application.
- Any change to the backup service.

## Decisions

- **Service name `auth`, container `Auth`**: the request calls it "server auth"; matches the hostname and the nginx upstream `http://auth:8000`.
- **Shared prod database, prefix `auth_`**: `tableNamePrefix` is concatenated verbatim by Casdoor, so the value is `auth_` (consistent with `wichteln_`). Alternative: a dedicated database — rejected, the user asked for the prod database with a prefix and this keeps backups covering it.
- **Connection via environment**: compose sets `driverName=postgres`, `dbName=homeserver`, `tableNamePrefix=auth_` and `dataSourceName` built from `${AUTH_DB_USER}`, `${AUTH_DB_PASSWORD}` and the fixed host/port/dbname/`sslmode=disable` (the Postgres key/value format). The credentials are new `.env` variables documented in `env.example`. Default values in `env.example` point at the existing `homeserver` user with `${PROD_DB_PASSWORD}`'s value placeholder; a dedicated Postgres role is possible but is not created automatically (the Postgres image only creates one user), so by default `AUTH_DB_USER=homeserver` and `AUTH_DB_PASSWORD` equals the prod password.
- **`origin=https://auth.gutschi.site`** so Casdoor generates correct redirect/callback URLs behind the proxy; `runmode=prod`.
- **Own certbot lineage** for `auth.gutschi.site` (like Wichteln), referenced in nginx at `live/auth.gutschi.site/`; the `*.gutschi.site` CAA already allows Let's Encrypt, so bind9 only needs the A record (and a serial bump).
- **nginx block** copies the Wichteln block (Host, X-Real-IP, X-Forwarded-*, Upgrade headers) pointing to `auth:8000`.
- **Healthcheck**: `wget` against `http://127.0.0.1:8000/` inside the container if the image contains it; otherwise a node-free TCP probe. nginx does not depend on `auth` being healthy (like Wichteln: `service_started`), so Casdoor problems never block the other sites.
- **Image pin**: an exact `casbin/casdoor` version tag chosen at apply time (latest stable); never `latest`, per the pinning requirement.

## Risks / Trade-offs

- [Casdoor may try to create the database/tables with the shared role] → Casdoor creates only its `auth_` tables (xorm sync) in the existing `homeserver` database; verify on first start and check the logs through Dozzle.
- [Shared DB role gives Casdoor access to all tables] → Accepted trade-off of the shared-database approach, same as Wichteln; a dedicated role can be introduced later via the env variables without changing the design.
- [nginx refuses to start without the certificate] → Issue the certificate through the running webroot before the config is deployed (README step), exactly as done for Wichteln.
- [Casdoor ships default admin credentials (`built-in/admin`, `123`)] → Must be changed immediately after first start; documented in the README.
- [Healthcheck binary may be missing in the image] → Verify at apply time with `docker run`; fall back to a different probe.

## Migration Plan

1. Merge; before the infrastructure deploy, add `AUTH_DB_*` to the server's `.env` and issue the `auth.gutschi.site` certificate (DNS must resolve first, so deploy bind9 first or issue after the zone is live).
2. Deploy; the infrastructure deploy recreates the stack. Open `https://auth.gutschi.site`, log in with the default admin and change its password.
3. Rollback: remove the service, block and record; the `auth_*` tables can be dropped manually.
