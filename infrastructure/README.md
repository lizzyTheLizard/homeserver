# Homeserver — Infrastructure & Operations Guide

> **Repository:** https://github.com/lizzyTheLizard/homeserver
> **Infrastructure source:** [`infrastructure/`](https://github.com/lizzyTheLizard/homeserver/tree/main/infrastructure)
>
> This document is the operator's manual for the self-hosted Homeserver stack.
> It is copied to the production installation and explains how to set the system
> up, what state it keeps, and how to perform day-to-day and emergency
> operations. It assumes a working Docker + `docker compose` (v2) host.

---

## 1. System setup — what is contained and how it is available

The entire stack is **self-hosted on a single home server** (no cloud provider,
no Terraform). A single `docker-compose.yml` brings up every component. The three
service images (`homeserver-web`,
`homeserver-wichteln` and `homeserver-dev-machine`) are published to GitHub
Container Registry as `ghcr.io/lizzythelizard/<name>:latest` by the per-service CI
workflows and pulled onto the server at deploy time (see [§6.8](#68-deploying--upgrading-the-application)).

### Components

| Concern         | Container (`container_name`)                 | Image                                                                 |
| --------------- | -------------------------------------------- | --------------------------------------------------------------------- |
| App (prod)      | `applicationprod` (`Prod-Application`)       | `ghcr.io/lizzythelizard/homeserver-web:latest`                        |
| WhatsApp (WAHA) | `waha` (`WAHA`), dev: `wahadev` (`DEV-WAHA`) | `devlikeapro/waha:latest-2026.10.1` (upstream image; not built by us) |
| Wichteln app    | `wichteln` (`Wichteln`)                      | `ghcr.io/lizzythelizard/homeserver-wichteln:latest`                   |
| Casdoor (auth)  | `auth` (`Auth`)                              | `casbin/casdoor:v4.33.0`                                              |
| Prod database   | `postgresprod` (`Prod-Database`)             | `postgres:16-alpine`                                                  |
| Dev database    | `postgresdev` (`Dev-Database`)               | `postgres:16-alpine`                                                  |
| Front TLS proxy | `nginx` (`Nginx`)                            | `nginx:alpine`                                                        |
| Auth proxy      | `caddy` (`Caddy`)                            | `caddy:2-alpine`                                                      |
| DNS             | `bind9` (`Bind9`)                            | `ubuntu/bind9:latest`                                                 |
| TLS issuance    | `certbot` (`Certbot`)                        | `certbot/certbot:latest`                                              |
| Backups         | `backup` (`Backup`)                          | `ghcr.io/lizzythelizard/homeserver-backup:latest`                     |
| Logs UI         | `dozzle` (`Dozzle`)                          | `amir20/dozzle:latest`                                                |
| DB UI (prod)    | `pgwebprod` (`Prod-Pgweb`)                   | `sosedoff/pgweb`                                                      |
| Development     | `dev-machine` (`Dev`)                        | `ghcr.io/lizzythelizard/homeserver-dev-machine:latest`                |

### How things are reachable

- **`nginx`** terminates TLS (Let's Encrypt certs) on the host and routes to
  the backends. If authentication is needed, requests are sent through `caddy`,
  which performs the basic auth. The following endpoints are reachable through
  nginx:

  | Public URL / port           | Basic auth | Backend                      | Purpose                |
  | --------------------------- | ---------- | ---------------------------- | ---------------------- |
  | `www.gutschi.site:443`      | —          | `applicationprod:3000`       | The application        |
  | `wichteln.gutschi.site:443` | —          | `wichteln:3000`              | Wichteln app           |
  | `auth.gutschi.site:443`     | —          | `auth:8000`                  | Casdoor (login / SSO)  |
  | `dev.gutschi.site:443`      | —          | `dev-machine:3000`           | Dev app (when running) |
  | `dev.gutschi.site:8443`     | dev        | `caddy` → `dev-machine:8080` | VS Code (code-server)  |
  | `dev.gutschi.site:8444`     | dev        | `dev-machine:4096` (direct)  | opencode web           |
  | `dev.gutschi.site:8445`     | dev        | `caddy` → `dev-machine:6006` | Storybook              |
  | `logs.gutschi.site:443`     | admin      | `caddy` → `dozzle:8080`      | Container logs         |
  | `www.gutschi.site:8443`     | admin      | `caddy` → `pgwebprod:8081`   | Prod DB web UI         |

- **`bind9`** is the authoritative DNS for `gutschi.site`, so the subdomains
  (`www`, `dev`, `logs`, `wichteln`, `auth`) resolve to the home server. Its zone template
  (`bind9/db.gutschi.site`) is rendered with `HOST_IP` substituted at start.
- **`certbot`** issues and auto-renews Let's Encrypt certificates into
  `./certbot/conf`; nginx reloads every 6h to pick up renewed certs.
- **`dozzle`** gives live container logs at `https://logs.gutschi.site`.
- **`pgwebprod`** is a web UI for the prod DB at `https://www.gutschi.site:8443`
  (admin auth).
- **`dev-machine`** is a full Linux dev environment (node:26-bookworm-slim) with Node 26,
  pnpm, Go, the GitHub CLI, PostgreSQL client tools,
  **code-server** and **opencode**, managed by `supervisord`. Access:
  - VS Code Remote SSH → `ssh dev@<host> -p 2222`
  - Browser VS Code → `https://dev.gutschi.site:8443`
  - opencode web interface → `https://dev.gutschi.site:8444` (user `opencode`, dev password; port 8444
    must be open on the home server)

In development Wichteln is not a separate container: `pnpm dev` inside `dev-machine` starts
Wichteln (`next dev` on port `3001`) as a local process next to the Next.js server. WhatsApp
runs in the separate `wahadev` container (its own `waha_dev_sessions` volume), reached from
`dev-machine` via `WAHA_URL=http://wahadev:3000` and the shared `WAHA_API_KEY` in `services/.env`.

### WhatsApp (WAHA)

`waha` runs the browser engine (`WHATSAPP_DEFAULT_ENGINE=WEBJS`) with one session per user; the web
application calls it directly over the internal compose network with the `X-Api-Key` header
(`WAHA_API_KEY` from `infrastructure/.env`, read by both WAHA and the web application). Its
dashboard and Swagger UI are disabled and nginx has no route to it. Session data lives in the
`waha_sessions` volume (`/app/.sessions`), deliberately not backed up: a lost session is re-paired
by scanning the QR code again. After the switch from the old wacli bridge every user scans once; the
old `whatsapp_data` volume can be deleted.

---

## 2. Prerequisites

Copy the template and fill in real values:

```bash
cp infrastructure/env.example infrastructure/.env
$EDITOR infrastructure/.env
```

The Wichteln app shares the production database (its tables are `wichteln_*`-
prefixed) and has its own secrets. The three `WICHTELN_*` values in
`env.example` are mandatory:

- `WICHTELN_SESSION_SECRET` — at least 32 random characters, e.g.
  `openssl rand -hex 32`.
- `WICHTELN_ADMIN_USER` / `WICHTELN_ADMIN_PASSWORD` — credentials for the
  admin area.

Without them the `wichteln` container reports unhealthy and returns `503`.

Casdoor (`auth`, <https://auth.gutschi.site>) also uses the production database, with
its tables prefixed `auth_`. It connects as the `homeserver` role with
`PROD_DB_PASSWORD` from `.env`, like the other services. Its initial admin login is `built-in/admin` / `123`: **change it
immediately** after the first start. The `auth_*` tables are part of the nightly backup.

For local development against `postgresdev`, the Wichteln app shares the dev
`homeserver` database (no separate database to create). `pnpm dev` starts it on
port `3001` alongside the other services (`pnpm dev:wichteln` starts it alone).
Like them it reads `services/.env`, which must contain `DB_CONNECTION_STRING`
plus Wichteln's unprefixed variables:

```bash
SESSION_SECRET=dev-only-wichteln-session-secret-0000   # at least 32 characters
ADMIN_USER=admin
ADMIN_PASSWORD=admin
```

Before first start you also need

1. **DNS** — `bind9` must resolve `*.gutschi.site` to this host. Set `HOST_IP`
   correctly and ensure your registrar/router points the zone at the server.
2. **TLS bootstrap** — Let's Encrypt certs do **not** exist yet; nginx will
   refuse to start without them. Follow [§5.1](#51-certificate-bootstrap) first.

---

## 3. Persistent state — what is stored where

Understanding where state lives is critical: destroying the wrong thing loses
data.

### Docker named volumes (managed by compose, live in the Docker data root)

| Volume                   | Holds                                                                      |
| ------------------------ | -------------------------------------------------------------------------- |
| `postgres_prod_data`     | Prod Postgres data directory (`/var/lib/postgresql/data`)                  |
| `postgres_wichteln_data` | Wichteln Postgres data directory — not yet included in the nightly backup  |
| `postgres_dev_data`      | Dev Postgres data directory                                                |
| `dev_home`               | The `dev` user's home (`/home/dev`) — git checkout, SSH keys, editor state |

These survive `docker compose down` / `up`. They are **only** removed by
`docker compose down -v` or manual `docker volume rm`.

### Host bind mounts

| Path on host                    | Mounted into                                            | Holds                                                                                                                                                                                                                                                                                              |
| ------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `./certbot/conf`                | `certbot:/etc/letsencrypt`, `nginx:/etc/letsencrypt:ro` | Let's Encrypt account + issued certs (`live/`, `archive/`, `renewal/`)                                                                                                                                                                                                                             |
| `./certbot/www`                 | `certbot:/var/www/certbot`, `nginx:/var/www/certbot:ro` | ACME HTTP-01 challenge files                                                                                                                                                                                                                                                                       |
| `./backup`                      | `backup:/backup`                                        | Nightly `pg_dump` dumps (`homeserver-prod-*.dump`), retained `RETENTION_DAYS` (31 in `docker-compose.yml`). The service runs as user `node` (uid 1000), so the host directory must be owned by uid 1000: `sudo chown -R 1000:1000 /opt/homeserver/backup` (the service refuses to start otherwise) |
| `./.env`                        | (read by compose `env_file`)                            | All secrets — **back this up securely**                                                                                                                                                                                                                                                            |
| `./nginx`, `./caddy`, `./bind9` | the respective containers                               | Config files (read-only)                                                                                                                                                                                                                                                                           |

---

## 4. Starting, stopping and recreating the system

### First start

```bash
# 1. Bootstrap TLS certs (see §5.1) so nginx can start
# 2. Launch everything:
docker compose up -d
docker compose ps          # verify all containers are "healthy"/"running"
```

### Everyday control

```bash
docker compose ps                       # status of all services
docker compose logs -f --tail=100 nginx # follow logs for one service
docker compose stop                     # stop all (keeps containers + volumes)
docker compose start                    # resume
docker compose restart caddy            # restart a single service
docker compose down                     # stop AND remove containers/networks
                                        # (volumes + bind mounts are kept)
docker compose down -v                  # DANGER: also deletes named volumes
```

### Recreating / pulling

```bash
docker compose pull                      # pull the latest GHCR images for the service containers
docker compose up -d                     # apply changed config / recreate changed services
docker compose up -d --force-recreate    # force recreate even if nothing "changed"
docker compose config                    # dry-run: validate the rendered compose file
```

### Where to look when something is wrong

- Live logs UI: **https://logs.gutschi.site** (dozzle, admin auth).
- Container health: `docker compose ps` shows the healthcheck state.
- Per-service logs: `docker compose logs <service>`.

---

## 5. Operational tasks

### 5.1 Certificate bootstrap

nginx needs the TLS certs to start, but certs can only be issued once the
`*.gutschi.site` names resolve to this host (DNS via bind9) **and** port 80 is
reachable for the ACME challenge. Bootstrap with certbot in **standalone** mode
(nothing else may hold port 80 during this step):

```bash
docker compose down            # ensure nothing is bound to :80
docker run --rm \
  -v "$PWD/certbot/conf:/etc/letsencrypt" \
  -v "$PWD/certbot/www:/var/www/certbot" \
  -p 80:80 \
  certbot/certbot certonly --standalone \
    -d dev.gutschi.site -d logs.gutschi.site -d www.gutschi.site
# Wichteln has its own certificate lineage:
docker run --rm \
  -v "$PWD/certbot/conf:/etc/letsencrypt" \
  -v "$PWD/certbot/www:/var/www/certbot" \
  -p 80:80 \
  certbot/certbot certonly --standalone -d wichteln.gutschi.site
# Casdoor has its own certificate lineage too:
docker run --rm \
  -v "$PWD/certbot/conf:/etc/letsencrypt" \
  -v "$PWD/certbot/www:/var/www/certbot" \
  -p 80:80 \
  certbot/certbot certonly --standalone -d auth.gutschi.site
docker compose up -d           # now nginx has certs and can start
```

Wichteln's nginx block reads `live/wichteln.gutschi.site/`, so that certificate
must exist **before** the config that references it is deployed; otherwise nginx
refuses to start. When the stack is already running, issue it through the
running webroot instead of stopping everything:

```bash
docker compose run --rm --entrypoint certbot certbot certonly \
  --webroot -w /var/www/certbot -d wichteln.gutschi.site
```

The same applies to `auth.gutschi.site` (`-d auth.gutschi.site`): its certificate must
exist before the nginx configuration referencing it is deployed, and its DNS record
must already resolve.

The certs land in `./certbot/conf/live/<domain>/` and are picked up by nginx.
`nginx` also serves the ACME challenge at `:80/.well-known/acme-challenge/`, so
subsequent renewals use the webroot method automatically (see below).

### 5.2 Check certificate status

```bash
# List all issued certs with expiry dates:
docker compose exec certbot certbot certificates

# Or inspect a single cert directly:
openssl x509 -enddate -noout -in certbot/conf/live/www.gutschi.site/cert.pem
openssl x509 -startdate -enddate -noout -in certbot/conf/live/www.gutschi.site/cert.pem
```

Certbot auto-renews when a cert is within 30 days of expiry (the `certbot`
container loops `certbot renew` every 12h); nginx reloads every 6h to load the
new certs. No manual action is normally needed.

### 5.3 Manually renew certificates

```bash
# Standard renewal (only renews if within the renewal window):
docker compose exec certbot certbot renew

# Force renewal immediately (e.g. before expiry or after a config change):
docker compose exec certbot certbot renew --force-renewal

# After forcing, make nginx reload the new certs right away:
docker compose exec nginx nginx -s reload
```

### 5.4 Manually trigger a backup

The `backup` container is a Node.js service that runs the nightly backup itself
(schedule in `BACKUP_SCHEDULE`, default `0 3 * * *`). To take an additional
backup right now (full `pg_dump` of prod → `./backup` → upload to OneDrive), start
the service once more with `--now`; this process runs one backup, prints its log
and exits, and does not touch the schedule of the running service:

```bash
docker compose exec backup node dist/main.js --now
```

The exit code is 0 only if the dump and the upload succeeded, so a successful
run proves the backup pipeline (DB connection + OneDrive upload) is healthy.

List local dumps:

```bash
ls -lh backup/
```

### 5.5 Recreate a database from a backup

Restore by hand with `psql` and `pg_restore` from **inside** the `backup`
container, which has the PostgreSQL client and can reach both databases. The
container knows the production connection string in `DB_CONNECTION_STRING` (the database
the service dumps), the dev database has a fixed one, and the dumps are in `/backup`:

```bash
# Restore into the DEV database:
docker compose exec backup sh -c 'psql "postgres://homeserver:homeserver@postgresdev:5432/homeserver?sslmode=disable" -v ON_ERROR_STOP=1 -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" && pg_restore --exit-on-error --dbname "postgres://homeserver:homeserver@postgresdev:5432/homeserver?sslmode=disable" /backup/<file>'

# Restore into PROD (replaces the production data, double-check the file first!):
docker compose exec backup sh -c 'psql "$DB_CONNECTION_STRING" -v ON_ERROR_STOP=1 -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" && pg_restore --exit-on-error --dbname "$DB_CONNECTION_STRING" /backup/<file>'
```

- The first command of each pair drops and recreates the `public` schema, the
  second restores the dump into it.
- **After restoring**, restart the target application so pending migrations run:
  `docker compose restart applicationprod` (or `dev-machine`).

To fetch a remote dump from OneDrive for a disaster recovery, download it to
`./backup` first (via the OneDrive web UI or `rclone`/`onedrive`), then restore.

### 5.6 Refreshing the OneDrive backup token

The delegated `ONEDRIVE_REFRESH_TOKEN` is rotated by Microsoft: when it is
rotated, the service logs `New refresh token issued - update ONEDRIVE_REFRESH_TOKEN
with: …` (`docker compose logs backup`). Put that value into `.env`, then:

```bash
docker compose up -d --force-recreate backup
```

To get a new token from scratch (for example when the old one expired), run the
Microsoft device-code flow for the app registration (`<app-id>` is
`MICROSOFT_GRAPH_APPLICATION_ID`; "Allow public client flows" must be enabled
for it):

```bash
curl -s https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode \
  -d client_id=<app-id> --data-urlencode 'scope=https://graph.microsoft.com/Files.ReadWrite offline_access'
# open the printed verification_uri, enter the user_code and sign in, then:
curl -s https://login.microsoftonline.com/consumers/oauth2/v2.0/token \
  -d client_id=<app-id> -d grant_type=urn:ietf:params:oauth:grant-type:device_code -d device_code=<device_code>
# put the refresh_token of the response into ONEDRIVE_REFRESH_TOKEN
```

### 5.7 Bootstrap / re-bootstrap the dev-machine

On first start the `dev-machine` entrypoint (`../dev-machine/entrypoint.sh`):

1. Sets the git identity from `GIT_NAME` / `GIT_MAIL`.
2. Appends every key in `DEV_SSH_KEY_PUB` to `/home/dev/.ssh/authorized_keys`.
3. Generates `id_ed25519` / `id_sshd` SSH keys if missing.
4. Verifies GitHub SSH auth; **if it fails it prints the public key to add**.
5. Clones `REPO_URL` into `/home/dev/workspace` and launches `supervisord`.

**First-time / new-key bootstrap flow:**

1. Make sure `REPO_URL`, `GIT_NAME`, `GIT_MAIL` and `DEV_SSH_KEY_PUB` are set in
   `.env`.
2. `docker compose up -d dev-machine`.
3. If GitHub auth fails, the container exits and prints a public key — add it to
   **https://github.com/settings/keys**, then:
   `docker compose up -d --force-recreate dev-machine`.
4. If you already have a key pair you want to use, put its **public** half in
   `DEV_SSH_KEY_PUB` (the private half stays on your workstation).
5. Authenticate opencode with a model provider once:
   `docker compose exec -it dev-machine opencode auth login`. The credentials
   persist in the `dev_home` volume; the `opencode-web` supervisord program
   serves the interface at `https://dev.gutschi.site:8444` (login: user `opencode`, the
   `DEV_PASSWORD`; opencode's own login, not caddy's).

For containers that only need the SSH server without the source checkout, set
`SKIP_GITHUB_BOOTSTRAP=1` in the service
environment to skip the GitHub auth check and the initial clone; the default
keeps the bootstrap above.

### 5.8 Change the dev-machine public-key auth

The `dev_home` volume persists `authorized_keys`, so changes survive restarts.

- **Add a key** (no restart needed):
  ```bash
  docker compose exec dev sh -c 'echo "<ssh-ed25519 AAAA... comment>" >> /home/dev/.ssh/authorized_keys'
  ```
- **Rotate / replace keys** via `.env`: update `DEV_SSH_KEY_PUB` and recreate:
  ```bash
  docker compose up -d --force-recreate dev-machine
  ```
  (Keys not present in `DEV_SSH_KEY_PUB` are not removed automatically — prune
  stale lines from `authorized_keys` manually if needed.)
- **Remove a key**: edit the file inside the container:
  ```bash
  docker compose exec dev vi /home/dev/.ssh/authorized_keys
  ```

### 5.9 Change passwords

**Admin / dev basic-auth (caddy, opencode):** edit `ADMIN_PASSWORD` / `DEV_PASSWORD` in
`.env`, then recreate caddy so it re-hashes them at startup (and `dev-machine`, which
receives `DEV_PASSWORD` as the opencode password):

```bash
docker compose up -d --force-recreate caddy dev-machine
```

**Prod database password:** changing `PROD_DB_PASSWORD` in `.env` updates the
connection strings used by `applicationprod` and `backup` —
but Postgres only applies `POSTGRES_PASSWORD` on **first** initialization. You
must also change the password inside the running DB:

```bash
docker compose exec postgresprod psql -U homeserver -c \
  "ALTER USER homeserver WITH PASSWORD '<new-prod-password>';"
```

Then `docker compose up -d --force-recreate applicationprod backup`
so the new `.env` value is picked up.

**Dev database password:** hardcoded to `homeserver`/`homeserver` in compose and
used by the dev-machine. Changing it requires editing `docker-compose.yml`
(`postgresdev` + `dev-machine` `DB_CONNECTION_STRING`) and recreating both —
only do this if you have a reason to.

### 5.10 Set up Brevo mail (backup reports)

The `backup` service mails the outcome of every run through
[Brevo](https://app.brevo.com/): always on failure, on success unless
`BACKUP_MAIL_ON_SUCCESS=false`. Recipient: `BACKUP_MAIL_TO` (default `matthias.graf@gutschi.site`).

1. In Brevo add the domain `gutschi.site` (Senders, domains & dedicated IPs) and
   create a sender matching `MAIL_FROM`.
2. Put the domain's verification code (the part after `brevo-code:`) into
   `BREVO_CODE`, an API key into `BREVO_API_KEY`, and set `MAIL_FROM` in `.env`.
3. Compare the DKIM CNAME targets (`brevo1`/`brevo2._domainkey`) in
   `bind9/db.gutschi.site` with the ones Brevo shows; fix the file if they differ.
4. `docker compose up -d --force-recreate bind9 backup`, then click "Authenticate" in Brevo.
5. Prove it: `docker compose exec backup node dist/main.js --now`.

A mail that cannot be sent is only logged; it never fails a backup.

---

## 6. Deployment & repository

- **Repo:** https://github.com/lizzyTheLizard/homeserver
- **Infrastructure folder:** https://github.com/lizzyTheLizard/homeserver/tree/main/infrastructure
- **CI/CD pipelines:** two workflows. Pushes to other branches run neither.
  - **Pull request** (`.github/workflows/pull-request.yml`, every pull request
    opened, updated or reopened; a newer push cancels the running one). These
    jobs run:
    1. **Lint** — `pnpm run lint:ci` from the repository root, always for every
       package, in parallel to the next two jobs.
    2. **Detect changes** (`.github/scripts/detect-changes.mjs`) — which of web,
       Wichteln, dev machine and infrastructure changed against the pull
       request's base. Root `package.json`, `pnpm-lock.yaml`,
       `pnpm-workspace.yaml` and `.nvmrc` count for every service; the
       pipelines' own files (`pull-request.yml`, `ci.yml`,
       `.github/actions/**`, `.github/scripts/**`) count for everything.
    3. **Change guard** (`.github/scripts/change-guard.mjs`) — requires an
       archived OpenSpec change named after the branch, no in-flight change
       folder, and every delta spec synced into `openspec/specs/`.
    4. **Test web** / **Test Wichteln** / **Test backup** — only for a changed
       service, after change detection.
    5. **Start stack** — only if a service or the infrastructure changed
       (documentation-only pull requests skip it), after change detection and
       in parallel to the tests. It builds the images of the changed services
       from the pull request, uses the published `latest` images for the
       others, and starts the whole stack with placeholder configuration until
       every container is healthy. Nothing is published.
    6. **Quality Gate** — always runs and fails if any job failed or was
       cancelled; skipped jobs count as passed. It is the only status check the
       `main` ruleset requires.
  - **CI** (`.github/workflows/ci.yml`, every push to `main` and manual
    dispatch; runs queue and are never cancelled). It repeats no check of the
    pull request. It builds and publishes all four images to GHCR
    (`ghcr.io/lizzythelizard/homeserver-<name>:latest`) whether or not they
    changed, then one **Deploy infrastructure** job syncs `infrastructure/` to
    the server, pulls all images and recreates the whole stack with
    `docker compose up -d --force-recreate --remove-orphans`, so every service
    is recreated and containers of services no longer in the compose file are
    removed. Deploys on the host are serialised with `flock`.
- **Dependency updates (Renovate):** the workflow `.github/workflows/renovate.yml`
  runs Renovate with the policy in `.github/renovate.json5`. It runs every second
  hour (UTC, on the hour), after every push to `main` and on demand
  (`gh workflow run renovate.yml -f log-level=debug`, then `gh run watch`; the
  log of each run is in the Actions tab). The workflow triggers are the only
  timing, `renovate.json5` has no schedule, so every run may open and update
  pull requests. Commits are authored as the owner's GitHub noreply address
  (`RENOVATE_GIT_AUTHOR`) and stay unsigned.
  It opens one pull request per outdated dependency (pnpm, GitHub Actions,
  Dockerfile and compose images) once the new version is a day old and keeps
  the Dependency Dashboard issue. Patch and minor updates use GitHub auto-merge
  and merge after "Quality Gate" passed; major updates stay open for manual
  review, and `postgres` major updates are ignored (they need a data migration
  and a matching client in `services/backup/Dockerfile`). The `main` ruleset
  does not require branches to be up to date, so Renovate only rebases a pull
  request that conflicts with `main`. Nothing else may push to a `renovate/*`
  branch, or Renovate stops rebasing it. A stuck pull request is rebased with
  the rebase checkbox in its description (or the Dependency Dashboard issue) at
  the next run, so dispatch the workflow to do it right away, or close it so
  that Renovate recreates it. The workflow authenticates with the Actions secret
  `RENOVATE_TOKEN`, not `GITHUB_TOKEN`, because pushes and merges made with
  `GITHUB_TOKEN` start no pipeline run. The token is a fine-grained personal
  access token limited to this repository with read/write access to contents,
  pull requests, issues and workflows (and read access to metadata and commit
  statuses); renew it before it expires (`gh secret set RENOVATE_TOKEN`). A
  GitHub App installation token works too (add `actions/create-github-app-token`
  in front of the Renovate step). The hosted Renovate GitHub App must not be
  installed on the repository, because two Renovate instances fight over the
  same branches.
