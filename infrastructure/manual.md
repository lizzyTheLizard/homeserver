# Homeserver — Operations Manual

How to operate the stack described in [README.md](README.md). All commands run on the home server in the installation directory (`/opt/homeserver`, where `docker-compose.yml` and `.env` live) and need Docker with `docker compose` v2. Read [Quirks](#quirks) once before you touch anything.

## Setup

```bash
cp infrastructure/env.example infrastructure/.env   # on a fresh checkout; the server already has its .env. then fill in the values
```

Before the first start you need:

1. **DNS.** `bind9` must resolve `ns`, `dev`, `logs`, `www`, `wichteln` and `auth` under `gutschi.site` to this host: set `HOST_IP` and point the zone of your registrar or router at the server.
2. **Certificates.** nginx does not start without them, see [Certificates](#certificates).
3. **Environment.** All variables in `.env` (see `env.example`) must be set.
4. **VoidAuth** (`auth.gutschi.site`) keeps its data in the schema `voidauth`. Create the role and schema once by hand **before the first start** (see [VoidAuth](#voidauth)).

Local development against `postgresdev` needs only `services/.env` (see the [root README](../README.md)).

## Start and stop

```bash
docker compose up -d                      # first start, and apply changed config or recreate changed services
docker compose ps                         # status; every container should be healthy/running
docker compose logs -f --tail=100 nginx   # follow one service
docker compose stop                       # stop all, keeps containers and volumes
docker compose start                      # resume
docker compose restart nginx              # restart one service
docker compose down                       # stop and remove containers and networks; volumes and bind mounts are kept
docker compose pull                       # pull the latest GHCR images
docker compose up -d --force-recreate     # recreate everything even if unchanged
docker compose config                     # dry run: validate the rendered compose file
```

When something is wrong, look at **https://logs.gutschi.site** (dozzle, admin login), at `docker compose ps` for the health state and at `docker compose logs <service>`. The pipeline deploys with `docker compose up -d --force-recreate --remove-orphans`, so a manual recreate is the same thing it does after every merge to `main`.

## Certificates

Certbot issues and renews Let's Encrypt certificates into `./certbot/conf`. Renewal is automatic (`certbot renew` every 12 h, certificates within 30 days of expiry); nginx reloads every 6 h to pick up new ones. Normally nothing needs to be done.

### Create certificates for the first time (bootstrap)

nginx needs certificates to start, and they can only be issued once the names resolve to this host and port 80 is reachable. Run certbot in standalone mode while nothing else holds port 80:

nginx loads one certificate per host (`certbot/conf/live/<host>/`), so each host gets its own certificate, issued with one command per host (a single command with several `-d` would put them all in the folder of the first name):

```bash
docker compose down
for host in dev logs www wichteln auth; do
  docker run --rm -v "$PWD/certbot/conf:/etc/letsencrypt" -v "$PWD/certbot/www:/var/www/certbot" -p 80:80 \
    certbot/certbot certonly --standalone -d "$host.gutschi.site"
done
docker compose up -d
```

The certificates land in `./certbot/conf/live/<domain>/`. When the stack is already running, issue a missing one through the running webroot instead (nginx serves `/.well-known/acme-challenge/` on port 80):

```bash
docker compose run --rm --entrypoint certbot certbot certonly --webroot -w /var/www/certbot -d <host>.gutschi.site
```

### Check status

```bash
docker compose exec certbot certbot certificates                                   # all certificates with expiry
openssl x509 -startdate -enddate -noout -in certbot/conf/live/www.gutschi.site/cert.pem
```

### Renew or recreate a certificate

```bash
docker compose exec certbot certbot renew                    # renews only what is within the window
docker compose exec certbot certbot renew --force-renewal    # renew now, e.g. after a config change
docker compose exec nginx nginx -s reload                    # load the new certificates right away
```

To recreate one lineage from scratch (broken or deleted certificate), remove it and issue it again with the bootstrap command above (or the webroot command while the stack runs):

```bash
docker compose exec certbot certbot delete --cert-name <domain>
```

## Backups

The `backup` service dumps the production database every night (`BACKUP_SCHEDULE`, default `0 3 * * *`) into `./backup`, keeps the dumps `RETENTION_DAYS` (31) days and uploads them to OneDrive.

**Take an additional backup now** (the exit code is `0` only if dump and upload succeeded, so it also proves the pipeline is healthy; the running schedule is not touched):

```bash
docker compose exec backup node dist/main.js --now
ls -lh backup/
```

**Restore a dump** by hand from inside the `backup` container, which has the PostgreSQL client and reaches both databases. The first command of each pair drops and recreates the `public` schema, the second restores:

```bash
# into the DEV database
docker compose exec backup sh -c 'psql "postgres://homeserver:homeserver@postgresdev:5432/homeserver?sslmode=disable" -v ON_ERROR_STOP=1 -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" && pg_restore --exit-on-error --dbname "postgres://homeserver:homeserver@postgresdev:5432/homeserver?sslmode=disable" /backup/<file>'

# into PROD (replaces the production data, double-check the file first!)
docker compose exec backup sh -c 'psql "$DB_CONNECTION_STRING" -v ON_ERROR_STOP=1 -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" && pg_restore --exit-on-error --dbname "$DB_CONNECTION_STRING" /backup/<file>'
```

Afterwards restart the target application so pending migrations run: `docker compose restart applicationprod` (or `dev-machine`). For a disaster recovery, download the dump from OneDrive into `./backup` first (web UI or `rclone`).

**OneDrive token.** Microsoft rotates `ONEDRIVE_REFRESH_TOKEN`; the service then logs `New refresh token issued - update ONEDRIVE_REFRESH_TOKEN with: …` (`docker compose logs backup`). Put the value into `.env` and run `docker compose up -d --force-recreate backup`. To get a new token from scratch, run the device-code flow for the app registration (`<app-id>` is `MICROSOFT_GRAPH_APPLICATION_ID`, "Allow public client flows" must be enabled):

```bash
curl -s https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode \
  -d client_id=<app-id> --data-urlencode 'scope=https://graph.microsoft.com/Files.ReadWrite offline_access'
# open the printed verification_uri, enter the user_code and sign in, then:
curl -s https://login.microsoftonline.com/consumers/oauth2/v2.0/token \
  -d client_id=<app-id> -d grant_type=urn:ietf:params:oauth:grant-type:device_code -d device_code=<device_code>
# put the refresh_token of the response into ONEDRIVE_REFRESH_TOKEN
```

**Brevo mail.** The service mails the result of every run through [Brevo](https://app.brevo.com/) (always on failure, on success unless `BACKUP_MAIL_ON_SUCCESS=false`, to `BACKUP_MAIL_TO`).

1. In Brevo add the domain `gutschi.site` (Senders, domains & dedicated IPs) and create a sender matching `MAIL_FROM`.
2. Put the verification code (the part after `brevo-code:`) into `BREVO_CODE`, an API key into `BREVO_API_KEY` and set `MAIL_FROM` in `.env`.
3. Compare the DKIM CNAME targets (`brevo1`/`brevo2._domainkey`) in `bind9/db.gutschi.site` with the ones Brevo shows and fix the file if they differ.
4. `docker compose up -d --force-recreate bind9 backup`, then click "Authenticate" in Brevo.
5. Prove it with `docker compose exec backup node dist/main.js --now`.

## Development machine

On first start the entrypoint (`services/dev-machine/entrypoint.sh`) sets the git identity from `GIT_NAME`/`GIT_MAIL`, appends the keys of `DEV_SSH_KEY_PUB` to `authorized_keys`, generates the SSH keys, checks GitHub access and clones `REPO_URL` into `/home/dev/workspace`.

**Bootstrap or re-bootstrap**

1. Set `REPO_URL`, `GIT_NAME`, `GIT_MAIL` and `DEV_SSH_KEY_PUB` (the public half of your own key) in `.env`.
2. `docker compose up -d dev-machine`.
3. If GitHub access fails the container prints a public key and exits: add it at https://github.com/settings/keys, then `docker compose up -d --force-recreate dev-machine`.
4. Authenticate opencode once: `docker compose exec -it dev-machine opencode auth login` (stored in the `dev_home` volume; the web interface is at `https://dev.gutschi.site:8444`).

For a container that needs only the SSH server without the checkout, set `SKIP_GITHUB_BOOTSTRAP=1` in its environment.

**Keys.** `authorized_keys` lives in the `dev_home` volume and survives restarts.

```bash
docker compose exec dev-machine sh -c 'echo "<ssh-ed25519 AAAA… comment>" >> /home/dev/.ssh/authorized_keys'   # add, no restart needed
docker compose exec dev-machine vi /home/dev/.ssh/authorized_keys                                             # remove
docker compose up -d --force-recreate dev-machine                                                              # after changing DEV_SSH_KEY_PUB
```

## VoidAuth

VoidAuth has no table prefix, so it gets its own schema `voidauth` in the production database, owned by its own role. The database role and schema must be created once, before the first start. With `VOIDAUTH_DB_PASSWORD` set in `.env`, run [`voidauth-init.sh`](voidauth-init.sh) in this directory to do this. It starts `postgresprod` if needed and is idempotent; run it again to apply a changed `VOIDAUTH_DB_PASSWORD`. Then start the stack with `docker compose up -d`.

The OIDC clients `web` and `wichteln` come from the environment of the `auth` service. Users, groups and ProxyAuth domains cannot be declared by environment and are created once in the admin UI (`https://auth.gutschi.site`, menu Admin):

1. **First admin.** After the first start take the reset link from `docker compose logs auth`, set a password and rename the user. Create your own user and give it the groups below.
2. **Groups.** Create `admin` (log viewer, database viewer), `dev` (code server, Storybook), `web` (web application) and `wichteln-admin` (Wichteln administrator). Groups are only ever assigned by an administrator here; self-registered users have none and can therefore only use Wichteln.
3. **ProxyAuth domains** (Admin → ProxyAuth Domains; the port is part of the domain, most specific entry wins). Add the following domains. The last entry is the fail-safe: a domain without a group would be open to every signed-in user.

   | Domain                    | Group   |
   | ------------------------- | ------- |
   | `logs.gutschi.site/*`     | `admin` |
   | `www.gutschi.site:8443/*` | `admin` |
   | `dev.gutschi.site:8443/*` | `dev`   |
   | `dev.gutschi.site:8445/*` | `dev`   |
   | `*/*`                     | `admin` |

   Port 8444 (opencode) is not protected by VoidAuth and has no domain. Delete `dev.gutschi.site:8444/*` if it still exists.

4. **Users of the web application** are invited (Admin → Invitations) with the same e-mail address they have always used in the web application, because its data is owned by that address. Add the group `web`.

### Client secrets

A client secret must consist of printable ASCII characters only. With anything else (for example `ü`, `§` or a tab) the sign-in fails with `invalid_client_metadata: invalid client_secret value`. Generate one with `openssl rand -hex 32`.

To check the secret in use without printing it (`true` means it is invalid; use `OIDC_wichteln_CLIENT_SECRET` for Wichteln):

```bash
docker compose exec auth node -e 'console.log(/[^\x20-\x7E]/.test(process.env.OIDC_web_CLIENT_SECRET.trim()))'
```

After changing a secret in `.env`, run `docker compose up -d --force-recreate auth applicationprod` (or `auth wichteln`). Development uses the same secrets, so change them in `services/.env` on the development machine too.

## Passwords

- **Users of the log viewer, database viewer, code server, Storybook, web application and Wichteln** are managed in VoidAuth: each person changes their own password there or resets it by mail.
- **opencode** (user `opencode`): change `OPENCODE_PASSWORD` in `.env`, then `docker compose up -d --force-recreate dev-machine`. Without it opencode does not start. It is the only protection of a public tool that runs shell commands: use a long random value (`openssl rand -hex 32`).
- **OIDC client secrets** (`WEB_OIDC_CLIENT_SECRET`, `WICHTELN_OIDC_CLIENT_SECRET`): see [Client secrets](#client-secrets).
- **VoidAuth database role:** change `VOIDAUTH_DB_PASSWORD` in `.env`, run `./voidauth-init.sh` to set it on the role and `docker compose up -d --force-recreate auth`.
- **Production database:** `PROD_DB_PASSWORD` in `.env` feeds the connection strings of `applicationprod`, `wichteln`, `pgwebprod` and `backup`, but Postgres applies `POSTGRES_PASSWORD` only on first initialization. Also change it inside the database, then recreate the users:

  ```bash
  docker compose exec postgresprod psql -U homeserver -c "ALTER USER homeserver WITH PASSWORD '<new-prod-password>';"
  docker compose up -d --force-recreate applicationprod wichteln auth pgwebprod backup
  ```

- **Dev database:** fixed to `homeserver`/`homeserver` in `docker-compose.yml` (`postgresdev`) and in `services/.env` in the dev home (`DB_CONNECTION_STRING`); change both and recreate `postgresdev` and the development machine, only with a good reason.

## Disk space

**On the machine (Linux):**

```bash
df -h                                    # free space per file system; look at the one holding /var/lib/docker and /opt/homeserver
du -xh --max-depth=1 / 2>/dev/null | sort -h | tail -15        # biggest top-level directories, -x stays on one file system
du -xh --max-depth=1 /opt/homeserver | sort -h                 # backups, certificates, configuration
sudo ncdu -x /                           # interactive browser, if installed
```

**What Docker uses:**

```bash
docker system df          # images, containers, local volumes and build cache, with the reclaimable share
docker system df -v       # per image, container and volume
```

**Clean up what is not needed:**

```bash
docker image prune -a     # all images no container uses (old GHCR versions after pulls)
docker builder prune      # build cache
docker container prune    # stopped containers
docker system prune -a    # all of the above plus unused networks; asks before it deletes
```

Run `docker compose up -d` afterwards so the stack is complete, because `-a` removes images of stopped services too (they are pulled again). **Never add `--volumes`** (`docker system prune --volumes`, `docker volume prune`) on this host without checking `docker volume ls` first: a volume counts as unused while its container is stopped, so it would delete `postgres_prod_data`, `dev_home` or `waha_sessions`. In the repository checkout on the development machine, `pnpm clean` removes build artefacts and `pnpm store prune` shrinks the pnpm store.

## Quirks

- **Never run `docker compose down -v`.** It deletes all named volumes: production database, dev home, WAHA sessions.
- **The backup directory must belong to uid 1000** (`sudo chown -R 1000:1000 /opt/homeserver/backup`); the service refuses to start otherwise.
- **A certificate must exist before the nginx block that references it is deployed**, and its DNS record must already resolve (this applies to `wichteln.gutschi.site` and `auth.gutschi.site`). Otherwise nginx refuses to start.
- **Changed certificates are visible only after an nginx reload**, which happens every 6 h on its own.
- **`.env` holds every secret**: back it up securely; it is not in the database backup.
- **Postgres reads the password only at first initialization**, changing `PROD_DB_PASSWORD` alone breaks the connection (see [Passwords](#passwords)).
- **VoidAuth prints the password-reset link of its first admin in its log** (`docker compose logs auth`), only on the very first start. Use it immediately.
- **VoidAuth down means no log viewer, database viewer, code server or Storybook.** SSH to the development machine (key based) is the way in; `docker compose` on the host still works.
- **`STORAGE_KEY` must never be lost or changed**, VoidAuth cannot decrypt its stored secrets without it. It is in `.env`, which is not in the database backup.
- **Not backed up:** the WAHA sessions (a lost one is re-paired by scanning the QR code).
- **Keys removed from `DEV_SSH_KEY_PUB` are not removed from `authorized_keys`**, prune the file by hand.
- **The dev database password is fixed** in `docker-compose.yml`.
- **`SKIP_GITHUB_BOOTSTRAP=1`** skips both the GitHub check and the clone of the development machine.
- **Restoring replaces data:** the restore drops the `public` schema first; double-check the target and the file.
- **Renovate branches:** nothing but Renovate may push to `renovate/*`, or it stops rebasing them. Do not install the hosted Renovate GitHub App on this repository, two instances fight over the same branches. The token `RENOVATE_TOKEN` (fine-grained PAT, repository only) expires: renew it with `gh secret set RENOVATE_TOKEN`.
