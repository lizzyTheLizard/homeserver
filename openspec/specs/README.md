# Gutschi.site capabilities

This folder holds the OpenSpec capabilities for Gutschi.site. This file records all the categories and sub-categories. New capabilities must go into one of them; do not add categories.

1. **[web](web/spec.md)** — the web application as a whole: the authenticated shell, access by
   application, sign-in, errors and events and server actions.
   - **[web/startpage](web/startpage/spec.md)** — the start page, its assistant chat and input.
     - [web/startpage/assistant](web/startpage/assistant/spec.md) — chat endpoint, conversations, skills and tools.
   - **[web/assistant](web/assistant/spec.md)** — the assistant application and who may use it.
     - [web/assistant/chat](web/assistant/chat/spec.md) — stored chats, tools and approval.
     - [web/assistant/microsoft](web/assistant/microsoft/spec.md) — mail, tasks, events and the Microsoft connection.
     - [web/assistant/whatsapp](web/assistant/whatsapp/spec.md) — the WhatsApp area.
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
   - [infrastructure/reverse-proxy](infrastructure/reverse-proxy/spec.md) — nginx, the VoidAuth-gated internal tools, the name server and TLS certificates.
   - [infrastructure/app](infrastructure/app/spec.md) — the shared database, migrations, VoidAuth and the Wichteln settings.
   - [infrastructure/dev-process](infrastructure/dev-process/spec.md) — how changes are made, the spec categories, the commit and pull request format.
