# Report: web-core
`openspec validate reorganize-specs --strict` passes. Delta files are in `openspec/changes/reorganize-specs/specs/web/{spec,admin/spec,cash/spec,cash/accounts/spec,cash/closing/spec,cash/reports/spec,cash/transactions/spec}.md`. `web/cash/projects` needs no change.

Strict validation forces a MODIFIED block to keep every existing scenario name. Where a scenario's claim was false I either kept the name with a corrected body, or REMOVED the requirement and ADDED a replacement under a new name. Those cases are marked "(replaced)".

## 1. Audit
### web/spec.md
| Requirement | Decision | Reason |
|---|---|---|
| requires an authenticated session | MODIFY | Only `/shared/auth/*` is public (proxy.ts). Health, static, PWA and well-known paths skip both auth and logging. Sign-out lands on a "Logged Out" page (auth/out/page.tsx), not on the sign-in. |
| Features are gated by the applications | KEEP | auth.ts `getApplications`, `getAuthenticatedUserSession` (401 on a missing app), Header filters apps. |
| shared design language | REMOVE | Colours, fonts and spacing in public/global.css are visual styling, not a behaviour contract. |
| Data changes go through server actions | KEEP | `toResponse` and `validateObject` match. Some actions (reports `close`/`reopen`, admin `saveProject`) check the session or validate input outside the error wrapper, or not at all. |
| Errors are reported with a status | MODIFY | Statuses are 400/401/404/500 (no forbidden factory). Expected failures ARE logged, as WARN without a stack, plus a WARN event. Unknown errors are logged as ERROR with a stack, plus an ERROR event. |
| Notable changes are recorded in the event log | MODIFY | Also records page-render failures and login/logout. Database errors are logged but create no event. Only the last 24 h is exposed (Event.ts). |
| schema kept current by migrations | KEEP | migrate.ts: hash check, order check, `XXX_` prefix not recorded, transaction. |
| database reached through one shared pool | KEEP | access.ts, setup.ts. |

### web/admin
| Requirement | Decision | Reason |
|---|---|---|
| Admin requires the administrator identity | KEEP | auth.ts, every admin server fn calls `getAuthenticatedUserSession('admin')`. |
| dashboard reports the build | KEEP | dashboard/server.ts `loadBuildInfo`. |
| dashboard reports the running instance | KEEP | `loadRunInfo`. |
| dashboard summarizes configuration and usage | MODIFY | The Config card shows database name, app URL and client ID with console links. |
| dashboard shows recent events | KEEP | EventsCard, `LOG_URL` link. |
| Metrics report general system figures | KEEP | metrics/server.ts. |
| Metrics report CoEditor and cash usage counts | KEEP | `loadCoeditorMetrics`, `loadCashMetrics`. |
| Metrics reflect the state when requested | KEEP | no polling in admin. |
| config page masks secrets | MODIFY | The pattern is case-insensitive (`/i`). |
| Cash administration manages projects | KEEP | admin/cash/server.ts. The delete confirmation comes from the shared Sidebar. |

### web/cash
| Requirement | Decision | Reason |
|---|---|---|
| books scoped to a project and a period | MODIFY | The accounts page IS addressed by project and period (`/cash/[project_id]/[period]/accounts`) but ignores the period. A foreign project gives a not-found page. |
| Account types determine presentation | KEEP | AccountType.ts. |
| Periods select the range | MODIFY | `CURRENT` is the previous month (confirmed). Garbage input throws an error. An impossible date such as 2026-02-31 is CLAMPED (verified with Temporal), not rejected. |
| Cash requires owning at least one project | KEEP | The grant overlaps with web/spec "Features are gated". Left as is. |
| Cash mutations recorded in the event log | KEEP | All cash server.ts files call `logEvent`. |

### web/cash/accounts
| Requirement | Decision | Reason |
|---|---|---|
| Accounts belong to a project and have a type | MODIFY | Schema is `z.string().min(1)` with no trim, so a whitespace-only name is accepted. Spec now says "empty". |
| listed by name, edited, deleted | KEEP | accounts/server.ts and Account.ts (`ORDER BY name`). |
| Deleting an account removes its ledger entries | KEEP | FK `ON DELETE CASCADE` (010_cash, 040/041). |
| Archived accounts remain visible but cannot be booked | MODIFY | Archived accounts are filtered in the booking selects, the monthly init and the close/capital/profit selects. They are NOT removed from account-journal filtering or from report links: ReportCard links any account that has a value. |
| Opening balances derived from earlier entries | KEEP | AccountJournal `getOpeningBalanceTransaction`. |

### web/cash/closing
| Requirement | Decision | Reason |
|---|---|---|
| Closing writes one closing per month | REMOVE + ADD (replaced) | The `do…while` in reports/server.ts `close` always writes the first month, so the "writes nothing for an empty range" claim is false. The first-month rule, the dates and the profit formula are kept in the replacement. |
| capital and profit accounts receive the closing | KEEP | RecalculateAccountTransactions `getClosingDetails`. |
| A closing locks the transactions up to its date | REMOVE (MERGE) | Duplicate of transactions "Transactions in a closed period cannot be changed". |
| Reopening removes its closings | KEEP | reports/server.ts `reopen`. |
| Closing entries appear as derived rows | KEEP | The "Closing yyyy-mm" description matches. |
| monthly workflow steps through states | KEEP | MonthlyState, `markAsChecked`, page.tsx. |
| imports Neon transactions from a CSV | MODIFY | Two steps. `initialize` stores the rows and `addNeonTransactions` creates transactions for the assigned rows plus the remaining one. |
| Shared transactions categorised | MODIFY | The mismatch check in MonthlyFinished is one-sided (`before + Vormonat < 0.01`), not "either direction". Categories are only suggestions. |
| Finishing does not itself write a closing | KEEP | `addSharedTransactions` only stores categories. |

### web/cash/projects
| Requirement | Decision | Reason |
|---|---|---|
| A cash project names a user's books | KEEP | Project.ts. |
| lists the user's projects read-only | KEEP | projects/page.tsx. |
| Deleting a project deletes its books | KEEP | FK cascade. |

### web/cash/reports
| Requirement | Decision | Reason |
|---|---|---|
| summarize balances by account type | KEEP | Reports.tsx. |
| Report values follow classification | KEEP | AccountTotal.ts (0.005 rule). |
| Archived accounts without a value hidden | KEEP | ReportCard filter. |
| expose close or reopen action | REMOVE + ADD (replaced) | The page always shows Close or Reopen. For all, open-ended or day periods it fails server-side (MonthlyPeriod `first`/`last` throw). It is not hidden. |

### web/cash/transactions
| Requirement | Decision | Reason |
|---|---|---|
| Transactions move an amount between two accounts | MODIFY | Description is `min(1)`, so whitespace is accepted. |
| Transaction input is validated | REMOVE + ADD (replaced) | The date is only `z.string()` (no real-calendar-day check). An impossible date would fail in the database. |
| closed period cannot be changed | MODIFY | The error is "closed period" and does not name which period. Merged in the closing lock. |
| existing transaction keeps its project | KEEP | journal/server.ts. |
| recalculates affected accounts | KEEP | `recalculateTransactions`. |
| general journal lists the period's transactions | KEEP | Sorted client-side, date DESC. |
| account journal shows movements with running total | KEEP | |
| account journal booking records one side | KEEP | AccountJournal `save`. |
| Derived ledger rows are not editable | KEEP | |
| account journal shows a balance chart | KEEP | BalanceChart returns null for no entries. |
| chart type and values match the total | KEEP | BalanceChartHelpers. |
| chart plots one point per group | KEEP | |
| Responsive chart layout | REMOVE | CSS/layout detail. |

## 2. NEW SPECS / ADDED requirements (all in web/spec.md)
- Sign-in and sign-out go through the identity provider (OIDC + PKCE, signed 1-week cookie, error page, login event).
- The application refuses to start without required configuration (config.ts).
- Amounts are shown in the configured locale and currency.
- The web application works as an installable app with an offline fallback (sw.js, 60 s ping to `/shared/ping`).
- No new capability paths proposed.

## 3. DEV-PROCESS CANDIDATES
None of the 8 specs contained coding-style or workflow rules. For reference, `AGENTS.md` has these conventions, not in my specs:
- Non-route folders in `app/` prefixed with `_`. True, but note `closing/__helper` uses a double underscore.
- CSS only in `*.module.css`, no inline styles. Not followed: Accounts.tsx, Input and Select use inline `style`, and `global.css` exists. Judge as partly outdated.
- One React component per file. Mostly true; Config.tsx has local components.
- Other conventions (single-line imports, oxlint/oxfmt, helpers last): not audited.

## 4. Uncertain / for the user to decide
1. Infrastructure candidates. Both could move to infrastructure/app (I left them in web/spec.md):
   - the migration requirement;
   - the shared pool requirement (including the type parsers).
   The config-required-at-startup requirement I added could go there too.
2. Possible bug: `close()` writes a closing even when the range is empty (the latest closing is already past the period). Not specified, not fixed.
3. Possible bug: the Vormonat mismatch check ignores negative sums.
4. Whitespace-only names and descriptions are accepted. The specs now say "empty". Tell me if trimming should be specified.
5. Design-language and responsive-chart requirements were removed as styling. Tell me if you want them kept.
6. `web/cash/CASH.md` says `CURRENT` is the current month. The code uses the previous month, and the spec follows the code.
