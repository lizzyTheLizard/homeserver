#!/bin/sh
# Creates the role and schema of VoidAuth in the production database.
# Run once before the first start of the stack, from this directory (needs .env with VOIDAUTH_DB_PASSWORD).
# Idempotent: running it again applies a changed VOIDAUTH_DB_PASSWORD and changes nothing else.
set -eu
cd "$(dirname "$0")"

password=$(grep '^VOIDAUTH_DB_PASSWORD=' .env | cut -d= -f2-)
[ -n "$password" ] || { echo 'VOIDAUTH_DB_PASSWORD is not set in .env' >&2; exit 1; }

docker compose up -d --wait postgresprod
docker compose exec -T -e VA_PW="$password" postgresprod sh -c 'psql -U homeserver -d homeserver -v ON_ERROR_STOP=1 -v pw="$VA_PW"' <<'SQL'
SELECT format('CREATE ROLE voidauth LOGIN PASSWORD %L', :'pw') WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'voidauth') \gexec
SELECT format('ALTER ROLE voidauth PASSWORD %L', :'pw') \gexec
CREATE SCHEMA IF NOT EXISTS voidauth AUTHORIZATION voidauth;
ALTER ROLE voidauth SET search_path = voidauth;
SQL
