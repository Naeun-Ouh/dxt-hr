# Issue 63 migration preparation — synthetic normalization only

No original Sheet1/2/3 workbook or approved 2024 profile template was supplied or
inspected. This is an explicit **synthetic normalized format**, not an adapter for
an unseen original. It never writes a database, creates grants, imports records,
or contacts a service. Real migration remains blocked on original columns and
reviewed mappings. Past Profile/Career migration and PPTX Export are removed from scope by PO D07.

`src/lib/project-migration/dry-run.ts` exports the exact ordered `HEADERS` contract.
All populated cells must be literal text; formulas, cached formulas, numeric Excel
cells and unexpected worksheets/headers fail rather than silently coercing values.
Synthetic workbooks are created in memory by `tests/project-migration-preview.test.ts`.
The three required worksheets are:

- `Sheet1`: project/contract source rows; explicit project source key/name, customer,
  nullable start/end, contract amount, currency, VAT.
- `Sheet2`: employee assignment source rows; exact project/employee source keys and
  names, nullable own source periods/month, manually supplied M/M and person amount.
- `Sheet3`: validation references only. `metric,key,expected` accepts PROJECT_ROWS,
  ASSIGNMENT_ROWS, PROFILE_ROWS (empty key), or CONTRACT_AMOUNT (currency key).
  A reference never creates a project, transaction, assignment or profile.
- Historical `Profiles2024`, if present, is excluded entirely: no candidate values, employee mapping or import plan is produced. PROFILE_ROWS reports zero. Original files are not deleted.

The accompanying private Master JSON is `{employees:[{id,name,sourceKeys:[]}],
projects:[{id,name,sourceKeys:[]}]}` using **existing** Master UUIDs and explicit source
keys. Exact names must match too; no fuzzy, name-only, automatic employee creation or
former-employee removal occurs. Duplicate IDs/keys in Master fail. Unknown or conflicting
row mappings remain null with reasons. No financial/customer data belongs in Master.

Unknown or invalid dates, amounts, VAT, currency and M/M stay null; original normalized
cell values remain in `sourceValues`. Date ordering problems are flagged. Decimals use
bounded exact string/BigInt arithmetic, never floating-point rounding or proration.
Known amount totals are raw source totals grouped by currency, **not verified contract
revenue**, do not include unknown amounts, and still include duplicate source rows.
Duplicate source keys/content and reconciliation mismatches are explicitly reported;
no row is silently dropped. VAT uncertainty remains a review blocker, with no invented
classification. Hashes identify source bytes, Master mapping, source sheet and row.

## Private CLI

```sh
node --import tsx scripts/project-migration-preview.ts \
  --format synthetic-v1 --source /private/tmp/synthetic-projects.xlsx \
  --master /private/tmp/synthetic-master.json --out /private/tmp/private-preview-new.json
```

Keep originals, Master snapshots and output reports outside Git. CLI output files are
new-only, mode 0600, rejected anywhere under this or another Git worktree even if invoked
from a different working directory. Stdout contains only row/reconciliation counts;
errors are generic and omit payloads. There is no apply, rollback, SQL, service-role,
DB URL, network, grant or activation path. The full private report contains source
values and must not be posted to PRs. Only synthetic tests/docs belong in this change.

Focused verification: four tests cover exact mappings/large decimals/nulls, duplicate
and conflict review, invalid dates, Sheet3 non-transaction semantics, unknown layouts,
formulas, CLI output isolation from outside the repository and no-overwrite/private mode.

## WP0: existing leave workflow project evidence boundary

Migration `20261130024251_carryover_private_project_projection.sql` follows the project/career capability migration. Original carryover cases, immutable snapshots/review notes and historical benefit plans remain stored unchanged. Raw reads are CEO-only. Normal-session, security-definer projections expose only the current employee's candidate status or an authorized leave manager's review fields. Official project dates, customer details, assignment snapshots and potentially sensitive free-text review notes are withheld from non-CEO readers. The derived year-end use guidance remains available without returning an official date.

`carryover_cases(p_manage)` derives self identity from the authenticated session; requesting management scope separately requires LEAVE_MANAGE. `carryover_evidence()`, `carryover_reviews()` and `leave_benefit_operations()` require LEAVE_MANAGE. Anonymous execution is revoked. Existing capture/manual attestation/review authorization and immutable evidence behavior are unchanged; the manual source date input is not populated from restricted records.

All new benefit previews omit the official project end date. Apply still compares the complete current preview, including case/evidence/account versions. Historical operation projections remove the official date for non-CEO managers; the original stored plan is retained. No leave entitlement, expiry, or automatic grant policy is changed.

Focused synthetic DB tests cover raw cross-role denial, owner scope, manager projections, CEO retained evidence, anonymous denial, preserved historical records and sanitized preview/apply/replay/reversal compatibility. These are local fixture tests, not staging verification.
