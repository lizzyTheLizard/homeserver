# Backup

Nightly dump of the production database, uploaded to a personal OneDrive. It is a small Node.js service of its own (own image with the PostgreSQL client, bundled by esbuild).

## How it works

- `main.ts` schedules a run with `croner` (`BACKUP_SCHEDULE`, default `0 3 * * *`). A run that is still going when the next is due makes that one skip, and a failed run does not stop the schedule.
- `backup.ts` runs `pg_dump` into `BACKUP_DIR` (`/backup`, a host directory that must belong to uid 1000) and deletes dumps older than `RETENTION_DAYS` (31).
- `onedrive.ts` uploads the dump to `ONEDRIVE_BACKUP_FOLDER` with a delegated refresh token. Microsoft rotates the token; the service logs the new one and it has to be put into `.env`.
- `mail.ts` reports every run through Brevo: always on failure, on success unless `BACKUP_MAIL_ON_SUCCESS=false`, to `BACKUP_MAIL_TO`. A mail that cannot be sent is only logged and never fails the backup.
- `node dist/main.js --now` takes one additional backup right now and exits with `0` only if dump and upload succeeded.

Only the production database is backed up; WhatsApp sessions are not. The variables are listed in [`infrastructure/env.example`](../../infrastructure/env.example).

## Development

`pnpm dev:backup` runs the service against the dev database into `services/backup/.backups` at its schedule; `pnpm --filter @homeserver/backup dev:now` takes one backup immediately. In development the service never sends mail and runs with placeholder OneDrive settings, so the dump is written locally but the upload fails unless real OneDrive settings are provided in `services/.env`.

Restoring, refreshing the OneDrive token, setting up Brevo and the quirks of the backup directory are described in the [operations manual](../../infrastructure/manual.md).
