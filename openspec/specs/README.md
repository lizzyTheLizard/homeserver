# Gutschi.site capabilities

This folder holds the OpenSpec capabilities for Gutschi.site. There are exactly five top-level
categories and no others: the four services (`web`, `wichteln`, `backup`, `dev-machine`) and
`infrastructure` for everything else. New capabilities must go into one of them (and one of the
sub-categories below, where the category has any); do not add categories.

The OpenSpec CLI lists capabilities alphabetically, so this file records the order they should be
read in.

1. **[web](web/spec.md)** — the web application as a whole: the authenticated shell, access by
   application, sign-in, errors and events, server actions and migrations.
   - **[web/startpage](web/startpage/spec.md)** — the start page, its assistant chat and input.
     - [web/startpage/assistant](web/startpage/assistant/spec.md) — chat endpoint, conversations, skills and tools.
     - [web/startpage/favorites](web/startpage/favorites/spec.md) — favorite management.
     - [web/startpage/microsoft](web/startpage/microsoft/spec.md) — mail, tasks, events and the Microsoft connection.
     - [web/startpage/whatsapp](web/startpage/whatsapp/spec.md) — the WhatsApp area.
   - **[web/coeditor](web/coeditor/spec.md)** — the CoEditor area.
     - [web/coeditor/editor](web/coeditor/editor/spec.md) — the editor and its command execution.
     - [web/coeditor/history](web/coeditor/history/spec.md) — the history page.
     - [web/coeditor/settings](web/coeditor/settings/spec.md) — profiles and templates.
   - **[web/cash](web/cash/spec.md)** — the project-scoped bookkeeping model.
     - [web/cash/accounts](web/cash/accounts/spec.md) — the chart of accounts.
     - [web/cash/projects](web/cash/projects/spec.md) — cash projects.
     - [web/cash/transactions](web/cash/transactions/spec.md) — transactions and the journal.
     - [web/cash/reports](web/cash/reports/spec.md) — the cash reports.
     - [web/cash/closing](web/cash/closing/spec.md) — closing and the monthly closing workflow.
   - **[web/admin](web/admin/spec.md)** — metrics, current configuration and cash administration.
2. **[wichteln](wichteln/spec.md)** — the Wichteln (secret Santa) application.
3. **[backup](backup/spec.md)** — the nightly production dump, its OneDrive upload and report.
4. **[dev-machine](dev-machine/spec.md)** — the development container.
5. **infrastructure** — everything that is not a service:
   - [infrastructure/pipeline](infrastructure/pipeline/spec.md) — the GitHub pipeline, publish, deploy and the pull-request guard.
   - [infrastructure/deployment](infrastructure/deployment/spec.md) — the docker-compose stack, images and volumes.
   - [infrastructure/reverse-proxy](infrastructure/reverse-proxy/spec.md) — nginx, Caddy, bind9 DNS and TLS.
   - [infrastructure/app](infrastructure/app/spec.md) — database, migrations, WAHA and other backing services.
   - [infrastructure/dev-process](infrastructure/dev-process/spec.md) — how changes are made, the spec categories and the coding conventions.
