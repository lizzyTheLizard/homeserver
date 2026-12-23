# Infrastructure

The whole stack is self-hosted on one home server: no cloud provider, no Terraform. A single `docker-compose.yml` brings up every component, the files in this folder are synced to `/opt/homeserver` on the server by the pipeline, and the images of our services are published to the GitHub Container Registry as `ghcr.io/lizzythelizard/homeserver-<name>:latest`. How to start, stop and maintain it is in the [operations manual](manual.md).

## Components

| Concern         | Container (`container_name`)                 | Image                                                           |
| --------------- | -------------------------------------------- | --------------------------------------------------------------- |
| App (prod)      | `applicationprod` (`Application`)            | `homeserver-web`                                                |
| Wichteln        | `wichteln` (`Wichteln`)                      | `homeserver-wichteln`                                           |
| WhatsApp (WAHA) | `waha` (`WAHA`), dev: `wahadev` (`DEV-WAHA`) | `devlikeapro/waha:latest-2026.10.1` (upstream, not built by us) |
| Auth (Casdoor)  | `auth` (`Auth`)                              | `casbin/casdoor:v4.33.0`                                        |
| Prod database   | `postgresprod` (`Database`)                  | `postgres:16.16-alpine3.24`                                     |
| Dev database    | `postgresdev` (`DEV-Database`)               | `postgres:16.16-alpine3.24`                                     |
| Front TLS proxy | `nginx` (`Nginx`)                            | `nginx:1.31.9-alpine3.24`                                       |
| Auth proxy      | `caddy` (`Caddy`)                            | `caddy:2.11.9-alpine`                                           |
| DNS             | `bind9` (`Bind9`)                            | `internetsystemsconsortium/bind9:9.21`                          |
| TLS issuance    | `certbot` (`Certbot`)                        | `certbot/certbot:v5.10.0`                                       |
| Backups         | `backup` (`Backup`)                          | `homeserver-backup`                                             |
| Logs UI         | `dozzle` (`Dozzle`)                          | `amir20/dozzle:v11.5.0`                                         |
| DB UI (prod)    | `pgwebprod` (`Pgweb`)                        | `sosedoff/pgweb:0.17.0`                                         |
| Development     | `dev-machine` (`DEV-Machine`)                | `homeserver-dev-machine`                                        |

## How it is reached

`bind9` is the authoritative DNS for `gutschi.site`: `www`, `dev`, `logs`, `wichteln` and `auth` resolve to the home server (the zone template `bind9/db.gutschi.site` gets `HOST_IP` at start). `nginx` terminates TLS with Let's Encrypt certificates that `certbot` issues and renews into `./certbot/conf`, and routes to the backends. Where a login is needed the request goes through `caddy`, which does the basic auth.

| Public URL / port           | Login          | Backend                      | Purpose                |
| --------------------------- | -------------- | ---------------------------- | ---------------------- |
| `www.gutschi.site:443`      | none           | `applicationprod:3000`       | The application        |
| `wichteln.gutschi.site:443` | none           | `wichteln:3000`              | Wichteln               |
| `auth.gutschi.site:443`     | none           | `auth:8000`                  | Casdoor (login/SSO)    |
| `dev.gutschi.site:443`      | none           | `dev-machine:3000`           | Development app (when running) |
| `dev.gutschi.site:8443`     | dev            | `caddy` → `dev-machine:8080` | VS Code (code-server)  |
| `dev.gutschi.site:8444`     | opencode's own | `dev-machine:4096`           | opencode               |
| `dev.gutschi.site:8445`     | dev            | `caddy` → `dev-machine:6006` | Storybook              |
| `logs.gutschi.site:443`     | admin          | `caddy` → `dozzle:8080`      | Container logs         |
| `www.gutschi.site:8443`     | admin          | `caddy` → `pgwebprod:8081`   | Prod DB web UI         |

WAHA is reachable only inside the compose network: the web application calls it with `WAHA_API_KEY`, its dashboard is disabled and nginx has no route to it. In development Wichteln is not a container; `pnpm dev` starts it as a local process in `dev-machine`, and WhatsApp runs in `wahadev`. Casdoor and Wichteln use the production database too, with `auth_*` and `wichteln_*` tables.

## Persistent state

| What                                 | Where                       | Holds                                                               |
| ------------------------------------ | --------------------------- | ------------------------------------------------------------------- |
| `postgres_prod_data`                 | named volume                | Production database                                                 |
| `postgres_dev_data`                  | named volume                | Dev database                                                        |
| `dev_home`                           | named volume                | Home of the dev user: checkout, SSH keys, editor and opencode state |
| `waha_sessions`, `waha_dev_sessions` | named volumes               | WhatsApp sessions, deliberately not backed up                       |
| `./certbot/conf`, `./certbot/www`    | host directories            | Certificates and ACME challenge files                               |
| `./backup`                           | host directory              | Nightly dumps, kept `RETENTION_DAYS` (31) days                      |
| `./.env`                             | read by compose             | All secrets, see `env.example`                                      |
| `./nginx`, `./caddy`, `./bind9`      | host directories, read-only | Configuration                                                       |

Volumes survive `docker compose down` and `up`; only `down -v` or `docker volume rm` remove them.

## Deployment

Three workflows in `.github/workflows`:

- **Pull request** (`pull-request.yml`): lint, change detection, the change guard (an archived OpenSpec change named after the branch), tests and a stack start for the changed services. The only required status check is "Quality Gate".
- **CI** (`ci.yml`, every push to `main`): builds and publishes all four images, then syncs `infrastructure/` to the server, pulls the images and recreates the whole stack with `docker compose up -d --force-recreate --remove-orphans`, serialised with `flock`.
- **Dependabot** (policy in [`.github/dependabot.yml`](../.github/dependabot.yml), `dependabot-auto-merge.yml`): dependency updates, one pull request per dependency, daily; patch and minor updates auto-merge after the Quality Gate, major updates get a label and a warning comment and wait for review (a `postgres` major carries the data migration warning).
