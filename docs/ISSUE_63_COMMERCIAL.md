# Issue 63 — CEO project commercial workspace

Issue #63 supersedes the old ADMIN/own/team official-project access policy. WP0 owns
that boundary; this slice requires `PROJECT_MANAGE` (active CEO only) on every server
page/action/export/download and repeats the same check in RLS/checked RPCs. No real
employee grants, source imports, hosted changes, Gmail or cron were performed.

## Stored facts and unknowns

The existing project and assignment IDs remain authoritative. `project_contract`
records explicitly entered contract date/title/amount/currency/VAT/reference and
VERIFIED / UNKNOWN / HISTORICAL classification. Unknowns remain null. VERIFIED needs
amount, known VAT and nonblank reference; historical performance is not a verified
contract total. Amount strings preserve exact decimal precision (up to 12 integer and
2 fractional digits); SQL repeats format constraints. Neither amount nor M/M is inferred.
`assignment_month` records one explicit month per assignment, nullable manual M/M
(up to 4 decimals) and person contract amount; it must overlap the existing assignment.
A partial month is not prorated. Changing assignment dates cannot strand monthly rows.

Contract and monthly bulk edits are atomic, project-lock ordered and expected-version
checked. Foreign project IDs, stale versions, duplicate month/IDs and malformed data
fail the whole batch. Each successful revision is preserved in CEO-only
`project_commercial_revision`; audit events store action/entity/actor/time without
monetary values. Omitted rows are not deleted. Existing assignment/project restrictive
FKs remain. Archive/restore retains references and permits ID/name catalog resolution.
Archived commercial records remain readable/exportable, but cannot accept new edits.

## Workspace and exports

Existing DXT v2 tables/toolbars support add, multi-cell paste, explicit bulk save and
Excel template/import preview/export. Excel never applies on upload; preview must be
applied to the working copy and saved. Existing IDs/versions are retained; new rows get
fresh IDs; name-based assignment guessing and formulas are rejected. Excel includes
only the CEO-authorized project's contracts/months and assignment selector values.

The list summary has an explicit **contract-date year** selector. It counts distinct
projects vs contracts, separates currency/VAT/verification groups, reports unknown
amount/date counts, and labels totals as contract amounts, never revenue. The regular
project list explicitly remains all-period, including records without a contract date.
The monthly table has its own local year filter; changing filters does not save data.

## Private contract files

`project_contract_document` stores one append-only file version per contract with
logical path, SHA-256, MIME/byte size, uploader/server timestamp and readiness.
PDF/PNG/JPG validation reuses the HR-document validator; limit 4 MiB. The
`project-contract-documents` bucket is private with **no authenticated or anon policies**.
The service adapter is server-only and never upserts. Reserve → validated upload →
ready preserves failed reservations as incomplete rather than publishing missing files.
Finalization requires the object to exist; replay does not duplicate ready events.
Downloads reauthorize CEO, read RLS metadata, record access, then verify size/hash before
returning `private, no-store`, attachment, nosniff and sandbox headers. No public/signed
URLs are stored or exposed. Old files remain downloadable after new versions/archive.
Pending grid changes must be saved before upload/archive to prevent refresh loss.

## Verification and remaining boundaries

`tests/project-commercial.test.ts`: exact/null/year summary, Excel roundtrip/formula
rejection; CEO-only rows and RPCs vs ordinary/designated ADMIN/employee/TL/specialists/
inactive/anon; direct table/Storage denial; atomic rollback, forged project/month,
stale writes, snapshot retention, archive and document readiness/version/replay.
`tests/e2e/project-commercial.spec.ts`: synthetic CEO paste/save/reload, Excel preview,
versioned PDF upload/download, archive/restore, screenshot and nonCEO endpoint/session
switch denial. Root runs the integrated browser suite and captures final screenshots.

Actual source VAT, partial-month M/M calculation and contract change business policy
remain unconfirmed. This slice only stores explicit entered facts and retained revisions;
it does not calculate/import real financials, approve contracts, recognize revenue,
create payroll or silently reconstruct unknown history. No source template was invented
for historical imports; the application input template is explicitly synthetic schema.

### PR #64 integrity review

`finish_project_document(uuid)` is removed by additive migration `20261130031901`.
The replacement is service-only and compares verified SHA-256/size/MIME with the
reservation and Storage metadata under the existing row lock. The authenticated
CEO still reserves/uploads via the authorized server action; the server re-reads
stored bytes with `readProjectObject` and reuses HR `validateDocument` before
finalizing. Ready replay remains idempotent and the audit actor is the original
uploader. No new library or public object access is introduced.

Focused synthetic checks: `project-document-integrity`, `project-commercial`,
`career-profile`, `project-access`, `carryover-project-privacy` tests and commercial/
career browser scenarios. Real PostgreSQL 17.6 role checks are reproducible with
`DXT_PG_BIN=/path/to/postgres/bin sh scripts/project-review/disposable.sh /new/report/path`.
The runner only creates a fresh marked loopback cluster, tests synthetic rows in a
rolled-back transaction, and stops it. It never accepts a hosted database URL.
It validates inactive membership/employee career denial, existing project/assignment
mutation RPC negatives, carryover projections, service-only finalize and replay.
Hosted Auth/Storage and actual source mapping are separate release checks.

PR #62 HEAD `f7ce75b38a09bcfbe389f1bd47412f032b61da4f`: bounded overlap review covers
only `src/lib/expenses/data.ts` and `tests/e2e/mock-supabase.ts`. The expense batch
reader remains EXPENSE_MANAGE-gated alongside the own-project catalog. Project
fixture table declarations were placed next to existing project tables to avoid
an adjacent insertion conflict with legacy-expense fixtures. Three-way content
integration is clean with both sets retained; no branches were merged or real
imports run. Final combined-runtime CI remains required when #62 is integrated.
