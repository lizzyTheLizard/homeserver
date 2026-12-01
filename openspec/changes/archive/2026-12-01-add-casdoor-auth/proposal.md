# Proposal

## Why

The home server has no identity provider of its own. Casdoor is an open-source identity and SSO platform that can become the central login for current and future services. It needs its own public hostname, certificate and database access first.

## What Changes

- Add a new `auth` service running Casdoor to the docker-compose stack.
- Casdoor stores its data in the shared production Postgres database, using the table prefix `auth_`, and receives its database credentials through environment variables.
- Publish the new hostname `auth.gutschi.site`: a DNS record in bind9, a Let's Encrypt certificate lineage issued and renewed by certbot, and an nginx HTTP-to-HTTPS redirect plus an HTTPS server block that forwards all requests to the `auth` service.
- Add the Casdoor variables to `infrastructure/env.example` and document the hostname, the certificate bootstrap and the service in `infrastructure/README.md`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `infrastructure`: adds the Casdoor `auth` service, its use of the shared database under a prefix, and the public hostname `auth.gutschi.site` (DNS, certificate, nginx routing).

## Impact

- `infrastructure/docker-compose.yml`, `infrastructure/env.example`, `infrastructure/README.md`
- `infrastructure/bind9/db.gutschi.site` (new A record)
- `infrastructure/nginx/nginx.conf` (new hostname in the port 80 block and a new 443 server block)
- New external image (`casbin/casdoor`, pinned to an exact version) and new tables `auth_*` in the production database, which the nightly backup covers automatically.
- Deploy order: the certificate for `auth.gutschi.site` must exist before the nginx configuration referencing it is deployed (see the README certificate bootstrap).
