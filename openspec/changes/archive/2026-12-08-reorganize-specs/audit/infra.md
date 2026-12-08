# Report: GROUP infra

Delta files written (all in `openspec/changes/reorganize-specs/specs/`): REMOVED-all at `infrastructure/`, `pipeline/`, `ci/change-guard/`, `workflow/`; ADDED (new capabilities, with Purpose) at `infrastructure/{pipeline,deployment,reverse-proxy,app,dev-process}/`. `openspec validate reorganize-specs --strict` passes; all descriptions are <= 500 chars.

## 1. Audit (old requirement -> new home)
### infrastructure (20)
| Requirement | Verdict | Reason / target |
|---|---|---|
| One docker-compose project | MODIFY -> deployment | ports verified in docker-compose.yml; "auth proxy" = caddy, now covers all internal services |
| Services wait for dependencies | MODIFY -> deployment | nginx also waits for auth (started); wichteln/auth/backup/pgweb wait for DB |
| Every service reports health | MODIFY -> deployment | only nginx, caddy, app, wichteln, waha, 2 DBs, backup have checks; auth, dozzle, pgweb, bind9, dev-machine, wahadev do not |
| Named volumes | MODIFY -> deployment | added waha_dev_sessions, backup host dir; certbot host dirs |
| nginx terminates TLS and routes | SPLIT -> reverse-proxy | now 3 reqs (HTTP redirect, hostnames, streaming timeouts) |
| Internal UIs gated by basic auth | MODIFY -> reverse-proxy | caddy.conf ports 8370/8371/8443/8445; opencode on its own split out |
| Certificates issued/renewed | KEEP -> reverse-proxy | certbot 12h, nginx reload 6h |
| DNS authoritative | MODIFY -> reverse-proxy | image is `9.21`, not `9.20` (spec stale) |
| Restart automatically | KEEP -> deployment | all `unless-stopped` except certbot |
| Wichteln own internal service | MERGE -> deployment/app | merged into "minimal published ports" + app |
| Images pulled from GHCR | KEEP -> deployment | no `build:` in compose |
| Wichteln stores data under prefix | MERGE -> app | merged with Casdoor prefix req into one shared-DB req |
| Infrastructure deploy recreates whole stack | REMOVE/replace -> pipeline | stale: there is no infra-changed deploy; CI always deploys whole stack (ci.yml `deploy-infrastructure`) |
| External images pinned | MODIFY -> deployment | merged with Dockerfile FROM pinning; bind9 exception is now `9.21` line |
| Web app configured for external services | MODIFY -> app | config.ts `required()` throws on missing var |
| Zone authorises Brevo | KEEP -> reverse-proxy | db.gutschi.site |
| Casdoor runs as internal service | MODIFY -> app | NO healthcheck on `auth` (old spec claimed one) |
| Casdoor stores data under prefix | MERGE -> app | tableNamePrefix auth_ |
| Auth hostname by DNS/cert/nginx | MERGE -> reverse-proxy | now just a hostname in the generic routing/DNS/cert reqs |
| opencode proxied on own port | KEEP -> reverse-proxy | nginx 8444 -> dev-machine:4096, 86400s, no buffering |
### pipeline (21)
| Requirement | Verdict | Reason / target |
|---|---|---|
| One quality gate | KEEP -> pipeline | pull-request.yml `quality-gate` |
| Linting fixes locally / reports in CI | REMOVE (local part) | CI part kept in lint req; local fix = tooling, see candidates |
| One shared lint configuration | KEEP (reworded) | root .oxlintrc.json/.oxfmtrc.json; dropped claim "shared setup action changes -> all services" (it is a pipeline change -> everything) |
| Linting checks formatting | MERGE | into lint req |
| Web tests three parallel projects | MODIFY | job runs the 3 projects sequentially, not in parallel |
| Integration tests in-memory DB | MERGE | into web test req (vitest.setup.ts PGlite) |
| Storybook needs browser | MERGE | into web test req (cached Chromium install) |
| Docker base images pinned | MOVE -> deployment | |
| Renovate opens PRs | MODIFY | "daily" was stale: runs every 2h; split into update scope + warnings reqs; removed "matches pnpm cooldown" (no pnpm config found) |
| Patch/minor auto-merge | KEEP | renovate.json5; "no up-to-date requirement" is a GitHub setting, unverifiable |
| Tool versions pinned in Dockerfiles | MERGE | into Renovate scope req (customManagers:dockerfileVersions, `# renovate:` markers) |
| PR and main run separate pipelines | KEEP | |
| PR pipeline lints whole repo | KEEP | |
| PR pipeline tests changed services | KEEP | |
| CI publishes every image | MODIFY | revision is passed as build args (not tags); push only :latest |
| CI deploys whole stack | MODIFY | rsync + pull + up --force-recreate --remove-orphans + image prune, flock 900s |
| PR pipeline detects changes | SPLIT | detection + widening req; scenario for `.nvmrc` etc. kept, infra widening only for pipeline files |
| PR pipeline starts the stack | KEEP | |
| Stack start healthy, beside tests | MODIFY | `--wait-timeout 300`, stack torn down with `down -v` |
| Renovate commits authored by owner | MERGE | into "Renovate runs as workflow" |
| Renovate runs regularly/after merges | KEEP | renovate.yml |
### ci/change-guard (2) and workflow (2)
| Requirement | Verdict | Reason |
|---|---|---|
| Pull requests carry only the archived change | KEEP -> pipeline | change-guard.mjs; scenarios reduced to representative ones |
| Archiving keeps the change name | KEEP -> pipeline | |
| Review on GitHub before archiving | MODIFY -> dev-process | STALE: config.yaml now opens a draft PR at apply |
| Archive collects follow-up changes | MODIFY -> dev-process | archive now marks the existing draft PR ready + auto-merge squash |

## 2. NEW behaviour added (no old spec)
- pipeline: change guard job also runs the unit tests of `.github/scripts/*.test.mjs`; stack start frees port 53 / placeholder certs; superseded-run cancelling as its own req; major-update warning titles/headers.
- reverse-proxy: CAA records (Let's Encrypt only); explicit routing for www/dev/logs/ports 8443-8445.
- deployment: dev services beside prod (dev DB, wahadev, opencode password); backup service config (schedule, retention); `.env` secrets handling.
- app: migration mechanism for web and Wichteln (hash table, order check, Wichteln advisory lock, `XXX_` temp files are web-only and left to web/spec.md which already has them); WAHA settings; Wichteln settings.

## 3. DEV-PROCESS CANDIDATES (no coding conventions covered by me; I wrote the change process into dev-process)
- Local lint fixes, CI only checks ("The linting task SHALL apply fixes when run locally and SHALL only report problems without changing files when run for CI"): relevant yes, true (`lint` has --fix, `lint:ci` only checks); belongs to the conventions agent.
- Formatting rules (2 spaces, single quotes, no semicolons, max width): relevant yes, true (.oxfmtrc.json; AGENTS.md says 160 columns).
- Integration tests run against in-memory DB with migrations / every server.ts has server.tests.ts: yes, true (vitest.config.mts, AGENTS.md); I kept the in-memory DB claim in the pipeline web-test req.
- AGENTS.md "Conventions" (underscore folders, CSS modules, one component per file, single-line imports, useIsClient, helpers at end): untouched by me; left for the conventions agent.

## 4. Uncertain / for the user
1. Capability index `openspec/specs/README.md` needs updating (not edited): remove the entries for `infrastructure` (old single spec), `pipeline`, `ci/change-guard`, `workflow`; add `infrastructure/pipeline`, `infrastructure/deployment`, `infrastructure/reverse-proxy`, `infrastructure/app`, `infrastructure/dev-process`; update any cross-links (infrastructure/README.md links to `openspec/specs/pipeline/spec.md`; change-guard sample paths use `ci/change-guard`).
2. `infrastructure/nginx/nginx-bootstrap.conf` is referenced nowhere (stale copy without `auth.gutschi.site`): delete?
3. `infrastructure/README.md` component table is stale (container names `Prod-*`, images `nginx:alpine`, `ubuntu/bind9`, no pinned tags vs compose `Application`, `Database`, `internetsystemsconsortium/bind9`).
4. Branch protection (Quality Gate only required check; no "up to date" requirement) is a GitHub setting and could not be verified from the repo; kept as stated.
5. Bind9 tag `9.21` is a floating minor line (old spec said 9.20); I allowed "major.minor release line" for the name server. Confirm this is intended.
6. Deleted: old "Infrastructure deploy" scenarios about a change to workflow/stack triggering a deploy - obsolete since CI always deploys everything.
7. Casdoor has no healthcheck; nginx only waits for it to be started. Add one?
8. The `infrastructure` delta file REMOVEs requirements of the old capability `infrastructure` while new capabilities live in sub-folders `infrastructure/*`: please check the archive/sync handles the old `infrastructure/spec.md` file being emptied.
