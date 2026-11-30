# 2026 historical expense migration

## WP-00: existing boundaries and mapping

`expense_claim` is unique by employee + month. `expense_item` belongs to a claim;
`expense_attachment` is a private monthly collection. `vehicle_travel_detail` currently
has a single item primary key. The new Grid and its validation/payment-date rules are
for current employee submissions. `scripts/legacy-dry-run.ts` and `/admin/migration-review`
are write-free generic previews; neither can reconstruct historical claim state safely.
Reuse Employee/Project Master, expense ownership/RLS, current display/export components,
ExcelJS and the existing private report convention. Never manufacture a Master row.

| Source | Target / handling |
| --- | --- |
| 경비 Raw | one expense_item per included, mapped, eligible source record |
| claimant + analysis month | existing employee UUID + unique monthly expense_claim; collision blocks whole apply |
| file/sheet/row and source SHA | item.legacy_source + unique source key; immutable batch manifest |
| original amount | exact decimal string retained; fractional values held by default; explicit row policy candidates, no silent rounding |
| usage date | DAY date or null for MONTH/UNKNOWN; original date retained; no invented day |
| account / provisional category | original account retained; conservative existing Purpose mapping |
| evidence / payment | original descriptor retained; actual receipt/payment both UNVERIFIED, no imaginary attachment/card |
| vehicle detail | multi-route provenance in legacy_source.vehicles, not added again to transaction amount |
| file reconciliation | included/excluded/version selection gate; excluded rows never reimported |
| summary/policy/notes sheets | audit/reference only, not transactions or executable policy |

Gap: normal schema required exact date and payment fields and had no historical status.
The additive `20261129121938_legacy_expense_archive.sql` adds one batch audit table,
claim batch reference and a `LEGACY` state (not submission or payment), and item provenance.
Required normal fields remain required unless DB validates the record belongs to a legacy
claim. Legacy claims cannot enter any ordinary edit/submit/pay RPC. Multi-route evidence is
stored as provenance rather than creating a duplicate travel/expense accounting subsystem.

## Transaction and access model

Apply and rollback functions are SECURITY INVOKER, executable only by the database owner;
PUBLIC, anon, authenticated and service_role are explicitly denied. There is no new web
apply API. The offline CLI defaults to dry-run and admits only an explicitly acknowledged
local disposable database. Production/remote targets are rejected. Mapping requires a real
Master UUID; ambiguity is held. Approval of a batch never means approval/payment of expenses.

Apply uses one transaction, source advisory lock and employee/month unique key. An existing ordinary
claim or active conflicting source aborts the whole transaction. Exact replay is checked against
source, plan, manifest and complete target snapshot. Rollback locks the batch and targets,
checks all persisted target fields, removes only that batch's rows, and keeps its manifest
and rollback timestamp. A changed target or added attachment blocks rollback. Failed steps
roll back atomically; retry only after investigating the report, never overwrite current data.

Private source workbooks, Master mappings, row-level reports and DB files live outside Git.
Only anonymous fixtures and synthetic verification evidence may be committed. No hosted DB,
Google account, Storage, Gmail, cron, approval notification or payroll is modified.

## Decisions before any operating import

Verify employee UUID mapping including former employees and homonyms, selected revision
of contested files, fractional rounding policy, date/vehicle uncertainties, receipt and
payment evidence, and any existing employee/month collision. Until then, retained records
remain review-only; no amount is silently treated as payable. Actual source report and final
command/test evidence are referenced in the Draft PR; operating apply and merge are excluded.

## Execution README (isolated validation only)

Use Node 22+ and PostgreSQL 17 `psql`. Keep every input/output outside the repository,
with private directory permissions. No credentials belong in arguments, reports or Git.

```sh
# Default mode is dry-run. A private Master snapshot is [{"id":"existing-uuid","name":"..."}].
node --import tsx scripts/expense-migration.ts --source /private/source.xlsx --master /private/master.json --out /private/dry-run.json
node --import tsx scripts/expense-migration.ts validate --source /private/source.xlsx --out /private/validation.json
# DXT_LEGACY_DATABASE_URL must be configured privately for a loopback disposable DB
# named dxt_legacy_*. Its database comment must be DXT_DISPOSABLE_LEGACY_TEST_ONLY.
# DXT_PSQL can specify the psql executable. Hosted/operating databases are rejected.
node --import tsx scripts/expense-migration.ts dry-run --source /private/anonymous.xlsx --out /private/test-plan.json
node --import tsx scripts/expense-migration.ts apply --source /private/anonymous.xlsx --batch APPROVED_UUID --approve-plan EXACT_PLAN_HASH --reason 'approved isolated test' --out /private/apply.json
node --import tsx scripts/expense-migration.ts verify --batch APPROVED_UUID --out /private/verify.json
# Repeat apply with the same source/batch/hash and a new report path: exact replay only.
node --import tsx scripts/expense-migration.ts rollback --batch APPROVED_UUID --confirm-batch APPROVED_UUID --out /private/rollback.json
node --import tsx scripts/expense-migration.ts verify --batch APPROVED_UUID --out /private/after-rollback.json
```

Output paths must be new files outside the repository and are reserved with mode 0600
before mutation. Each report contains sheet inventories, original rows, source keys,
file selection/revisions, vehicle reconciliation, exceptions, duplicates, employee/month/
purpose totals, eligible target records and existing claim collisions. They are sensitive.
A private report failure is not permission to retry blindly: verify the batch first.
The source hash pins the workbook; the approved plan hash additionally pins mapped records.
No operating apply procedure is enabled in this release. A later, separately reviewed
operating run must validate backups, exact Master mappings and the approved report first.

## Private source reconciliation

The supplied workbook was read without modification. Exact decimal XML lexemes and date
precision are retained. Actual employee/file counts, financial totals, row-level exceptions,
source-target reconciliation and source hash are kept in private reports outside Git.
No actual source transaction has been applied to a database. Eligibility remains blocked
without a verified Employee Master snapshot and resolution of source review findings.

Missing documents do not create zero rows. Duplicate candidates are not deleted. Exact
unique normalized project names from linked vehicle evidence may connect an existing
Project Master UUID; missing, ambiguous or multi-project references remain unlinked with their source labels preserved. The CLI reads
the local project master or accepts a private `--projects` snapshot in id/name format.
Default whole-won eligibility requires exact equality; approved row selections may name a rounding candidate. Receipt and
payment evidence remain unverified even for eligible historical records. Review financial
reconciliation through the private reports, never through public PR attachments or logs.

## UI and regression boundary

Existing `/expenses`, `/admin/expenses` and `/api/expenses/export` are reused. Legacy
monthly records have a readonly review layout and route evidence; admin filters separate
source/review/type/project. The explicit legacy review export contains original decimal
strings and vehicle evidence. Ordinary payment exports and submitted/payable totals exclude
legacy claims. Migration batch history is visible only to EXPENSE_MANAGE. Employee reads
retain existing owner RLS, including direct item/claim requests; Team Leader gets no access.
Normal Grid validation, monthly receipts, payment edit windows and all existing RPCs remain
unchanged. The new null-date exception is constrained to legacy claims at DB level.

## Validation evidence

- Full existing unit/DB suite: 188 passed before the final additional source/CLI guards;
  final source + DB focused suite: 15 passed, CLI safety guards: 2 passed.
- Production build, TypeScript and ESLint pass. Leave-race runner safety tests: 4 passed.
- New real-browser scenario covers readonly MONTH dates, exact-string review export,
  ordinary payment-export exclusion, employee cross-user UUID and forged admin query,
  Team Leader denial and manager review filters. Screenshots use anonymous fixtures only.
- Separate **PostgreSQL 17.6**, not PGlite: anonymous 1-row / 12,000-won workbook applied,
  exact target verified, repeated without count/amount growth, second-row failure rolled
  back atomically, batch rolled back and absence verified. An unrelated ordinary claim
  remained byte-equivalent. Invented submitted/payment/lock dates: 0; mail deliveries: 0.
  The disposable cluster was stopped after verification. This does not claim hosted UAT.
- CLI regression guards verify that changing the launch directory cannot put reports in
  the real repository, and inherited libpq routing/credential variables cannot override
  the explicitly validated loopback target. Password prompting is disabled.

Final full browser and GitHub CI outcomes are recorded on the Draft PR at its exact HEAD.
No actual-source record has been applied to any database. No migration has been applied
on staging or production. Review the private mapping/reconciliation reports before any
separate operating approval; the current CLI intentionally cannot execute hosted apply.

Local full browser regression: **110/110 passed**, including the new legacy review scenario.

## Follow-up batches and explicit row review

Additive migration `20261130013859_legacy_expense_batches.sql` retains the old migration.
The workbook hash is no longer unique per batch. Active source-row keys remain globally
unique; changed source content with the same identity cannot overwrite an imported row.
Rows in later batches can share an existing LEGACY employee/month claim. Ordinary claims
still block historical imports in the same employee/month: no mixing, overwriting or
silently converting ordinary submissions. Claim batch ID records the original creator;
each item's batch ID determines ownership and rollback scope.

All offline mutations take the same transaction advisory lock. Snapshots include the batch's
own items and their claim headers. Rolling back one batch preserves other batches, deletes
only empty legacy headers, and retains manifests. Reusing a rolled-back batch ID is denied.
A new batch must explicitly reference the most recent prior batch for each reimported row
(`reimport_from_batch`), with a newly approved exact plan. Missing/wrong references fail.
A source duplicate is a conflict, never silently skipped. Snapshot conversion refuses to
bless pre-existing target changes. Failed operations remain atomic.

Optional private `--selection /private/selection.json` chooses a partial plan:

```json
{"sourceHash":"workbook-sha256","rows":[{"sourceKey":"row-key-sha256","roundingPolicy":"HALF_UP","reimportFromBatch":"prior-rolled-back-uuid"}]}
```

Omit `reimportFromBatch` on first import. The selection must pin the workbook, contain unique
known keys, and resolve every selected row's blockers. It cannot override revision-selection,
identity, date/category or reconciliation holds. No selection means only default eligible
rows. Source amounts remain exact decimal strings in provenance and the immutable manifest;
management amounts are whole won. Candidate policies are EXACT (default), HALF_UP (ties up),
TRUNCATE and CEILING, calculated with integer decimal arithmetic. Dry-run reports compare all
candidates without selecting one. Selected row policy and reimport reference enter the plan
hash. DB recalculates the expected amount and rejects disagreement or out-of-range values.
An explicit original zero row is preserved, labelled evidence-only and excluded from payment
exports along with all LEGACY records; missing or invalid amounts never become zero.

Project-unmapped records can be archived while preserving raw linked vehicle/project labels.
Later linking reuses the existing Project Master and owner-only offline tool:

```sh
node --import tsx scripts/expense-migration.ts link-project --item REVIEWED_ITEM_UUID --project REVIEWED_PROJECT_UUID --confirm-item REVIEWED_ITEM_UUID --reason 'approved mapping review' --out /private/link.json
```

The same loopback/disposable-only restriction applies. It accepts only an unlinked legacy
item, verifies its batch snapshot, and appends mapping evidence (operator, server timestamp,
reason, source key and project). Exact repeat is idempotent; replacing a linked project is
blocked. Original provenance and money are unchanged. Mapping events cannot be updated or
deleted, survive rollback, and are inaccessible to API roles. The reviewed target snapshot
is updated atomically, so subsequent replay/rollback remain verifiable.

No actual employee status is inferred or updated. A matching Master name is an identity
candidate, not confirmation of retirement. Actual former-employee status and competing file
revision selection still require source confirmation. Operating import remains disabled;
separate approvals, backup/restore verification, refreshed conflict checks and a private
approved plan are required before any future operating execution. No source/master private
data or financial reconciliation results are included in this document.

Follow-up focused verification: 21 parser/CLI/DB tests and the real-browser legacy scenario
pass with anonymous fixtures. PostgreSQL 17.6, two independent connections: exactly one
concurrent duplicate insert succeeds; rollback racing a follow-up batch preserves that
batch; explicitly approved reimport succeeds. All synthetic legacy rows were rolled back.
This extends prior isolated verification; it is not a hosted or actual-source import.
