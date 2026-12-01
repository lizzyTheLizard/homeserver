# Tasks

## 1. DNS

- [x] 1.1 Add `auth IN A __HOST_IP__` to `infrastructure/bind9/db.gutschi.site` and bump the SOA serial; verify the file keeps the template placeholder and the serial is higher than before.

## 2. Casdoor service

- [x] 2.1 Choose the exact current stable `casbin/casdoor` tag and confirm from the Casdoor documentation that the image ships its own healthcheck, so none is declared in compose.
- [x] 2.2 Add the `auth` service (container `Auth`, restart `unless-stopped`, image pinned, no published ports, `depends_on` `postgresprod` healthy, env `driverName`, `dataSourceName` using the `homeserver` role and `${PROD_DB_PASSWORD}`, `dbName`, `tableNamePrefix: auth_`, `origin`, `runmode`) to `infrastructure/docker-compose.yml`; verify with `docker compose config` and that the stack starts with the service healthy and `auth_*` tables present in the database.
- [x] 2.3 Add `nginx` `depends_on` for `auth` with `condition: service_started`; verify with `docker compose config`.
- [x] 2.4 Confirm no new environment variable is needed (the existing `PROD_DB_PASSWORD` is reused); verify the compose file references only variables defined in `infrastructure/env.example`.

## 3. nginx and certificate

- [x] 3.1 Add `auth.gutschi.site` to the port 80 `server_name` list and a 443 server block (certificate `live/auth.gutschi.site/`, proxy to `http://auth:8000` with the standard proxy and upgrade headers) in `infrastructure/nginx/nginx.conf`; verify with `nginx -t` in the pinned nginx image using a stub certificate.
- [x] 3.2 Check `infrastructure/nginx/nginx-bootstrap.conf` and add the hostname if it lists the other hostnames; verify by reading it.

- [x] 3.3 Add `auth` to the placeholder-certificate loop of the stack start-up check in `.github/workflows/pull-request.yml`, so nginx starts in CI; verify by reading the loop.

## 4. Documentation and spec

- [x] 4.1 Update `infrastructure/README.md`: service table, the reachability table and hostname list, the certbot bootstrap (own lineage for `auth.gutschi.site`, webroot command), the Casdoor environment variables and the note to change the default admin password; verify the README has no stale hostname list.
- [x] 4.2 Run `pnpm lint` and the pipeline's compose start-up check if runnable locally; verify no failures.
