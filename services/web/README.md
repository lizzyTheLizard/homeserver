# Web

The Next.js portal at [www.gutschi.site](https://www.gutschi.site) (dev: `http://localhost:3000`). It bundles several apps behind one Microsoft Azure AD (OpenID Connect) login. It uses the App Router with React Server Components; mutations are Server Actions in a `server.ts` next to each `page.tsx`, there is no separate API layer.

| App           | Description                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------- |
| **Cash**      | Double-entry bookkeeping for private finances: projects, journals, accounts, reports, monthly closing |
| **CoEditor**  | AI-powered document editor backed by an OpenAI-compatible model                                       |
| **Admin**     | Administration dashboard: metrics, configuration, project management                                  |
| **Startpage** | Browser start page with favourites, the AI assistant chat, Microsoft mail/tasks/calendar and WhatsApp |

Shared code lives in `app/shared/`. Each app's own specification is in [`openspec/specs/web`](../../openspec/specs/web/spec.md).

## Authentication

`proxy.ts` runs before every route. It validates the iron-session cookie and sends unauthenticated users to the OIDC provider, VoidAuth (`startLogin()` in `app/shared/auth/auth.ts`; scope `openid profile email groups`, only members of the group `web` get a session, see `claims.ts`); AJAX requests get `401` instead. `/shared/auth/*`, `/shared/ping`, static assets and Next.js internals bypass it. There is no users table: rows are owned by the user's email (`owner_email`, from the OIDC `email` claim, so a user's VoidAuth e-mail must equal the one used before).

The admin application is granted to members of the VoidAuth group `web_admin`. The granted applications are stored in the session, so a change takes effect at the next sign-in.

A refused sign-in creates no session; the cookie only keeps the account's name (`refusedUser`) for the user menu, which also offers "Settings" (the VoidAuth account page). "Logout" (`/shared/auth/logout`) clears the cookie and then ends the VoidAuth session, where the user confirms. VoidAuth returns to `/shared/auth/out`, which is allowed by `OIDC_web_CLIENT_POST_LOGOUT_URLS` in [`docker-compose.yml`](../../infrastructure/docker-compose.yml); without https (localhost) no return address is sent and VoidAuth shows its default page.

## Assistant and WhatsApp

The startpage hosts the assistant: the streaming chat endpoint `POST /startpage/assistant/chat` (newline-delimited JSON, conversations live in the memory of the web process) with its model, skills and tools in `startpage/assistant/`. Microsoft Graph logic (token, mail, todo, calendar workers) is in `startpage/microsoft/_external/`.

WhatsApp goes directly to a [WAHA](https://waha.devlike.pro) container over its REST API (`WAHA_URL`, `WAHA_API_KEY`), with one WAHA session per user. The sessions live in a Docker volume that is deliberately not part of the backup; a lost session is re-paired by scanning the QR code again. The client is in `startpage/whatsapp/_external/`.

## Database and migrations

The pool is created lazily on first use in `app/shared/_external/db/setup.ts`, which also runs the migrations in [`db/`](db) at that moment. Every query goes through `transactional(fn)` (`BEGIN`/`COMMIT`/`ROLLBACK`) or `nontransactional(fn)` in `app/shared/_external/db/access.ts`.

Migrations are plain SQL files run in filename order, named with a numeric prefix, e.g. `070_schema_fixes.sql`:

- **Append-only.** An applied migration is hashed and stored in the `migrations` table; editing it aborts startup. Add a new migration instead.
- **Skip-by-prefix.** Files starting with `XXX_` run on every startup and are not recorded. Use them to iterate locally and rename them to a numeric prefix before merging.
- **Order matters.** Every migration must run after all previous ones. A removed, modified or out-of-order migration aborts startup.
- **One migration, one logical change.**
- **SQL format.** The splitter (`splitSql.ts`) understands quoted strings, dollar-quoted blocks and comments, so `;` inside string literals or PL/pgSQL bodies is safe.

Wichteln has its own `db/` folder and runner with the same rules.

## Configuration

Read in `app/shared/config.ts`; production fails fast on a missing value, development has defaults. The variables are `APP_URL`, `DB_CONNECTION_STRING`, the VoidAuth OIDC client `web` (`CLIENT_ID`, `CLIENT_SECRET`, `LOGIN_ISSUER` = `https://auth.gutschi.site/oidc`; in production compose sets them from `WEB_OIDC_CLIENT_SECRET`), the session cookie (`COOKIE_NAME`, `SESSION_PASSWORD`), `AI_API_KEY`, the `MICROSOFT_GRAPH_*` credentials (Entra, only for mail, tasks and OneDrive), `WAHA_URL`/`WAHA_API_KEY` and `LOG_URL`. The full list with comments is [`infrastructure/env.example`](../../infrastructure/env.example); in development everything is read from `services/.env`.

## Tests

Vitest runs three projects (`vitest.config.mts`):

- `unit`: `**/*.tests.ts` except `server.tests.ts`, no database.
- `integration`: every `server.ts` has a `server.tests.ts` that runs against in-memory PGlite seeded with all migrations from `db/`.
- `storybook`: story interaction tests in headless Chromium via Playwright. Install the browser once with `pnpm exec playwright install --with-deps`.

Storybook itself runs with `pnpm --filter @homeserver/web storybook` on port 6006.
