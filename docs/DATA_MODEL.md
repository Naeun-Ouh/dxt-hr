# Initial Data Model

This is a logical model, not a final physical schema.

## Identity / Organization

### employee
- id
- name
- english_name?
- company_email
- phone?
- birth_date
- gender?
- profile_image_url?
- department_id
- title
- hire_date
- employment_status: ACTIVE | INACTIVE
- work_location?
- created_at
- updated_at

### employee_role
- employee_id
- role

### organization
- id
- name
- parent_id?
- type?

### employee_private_hr
Restricted by PRIVATE_HR_ACCESS.
- employee_id
- resident_registration_number_encrypted
- address_encrypted
- bank_name
- bank_account_encrypted
- salary_encrypted
- emergency_contact_encrypted

## Project / Career

### project
- id
- customer_name
- name
- start_date
- current_end_date
- pm_employee_id?
- work_location?
- status

### project_extension
- id
- project_id
- previous_end_date
- new_end_date
- reason?
- created_at
- created_by

### project_assignment
- id
- project_id
- employee_id
- start_date
- end_date?
- role
- status

### career
- id
- employee_id
- project_id?
- job_function
- role
- responsibilities
- start_date?
- end_date?
- created_at
- updated_at

### career_skill
- career_id
- skill

## Leave

### leave_policy
For v1 policy constants/configuration where needed.

### leave_grant
- id
- employee_id
- leave_type
- days
- granted_at
- valid_until?
- source

### leave_request
- id
- employee_id
- leave_type
- start_date
- end_date
- half_day_type?
- requested_days
- reason?
- late_request_reason?
- exception_reason?
- status: PENDING | APPROVED | REJECTED | CANCELLED
- approver_id?
- approved_at?
- rejected_at?
- created_at

### leave_ledger
Authoritative transaction ledger.
- id
- employee_id
- leave_bucket
- transaction_type
- days_delta
- reference_type?
- reference_id?
- reason?
- occurred_at

### holiday_calendar
- id
- date
- name
- type: STATUTORY | SUBSTITUTE | COMPANY
- source

### weekend_work
- id
- employee_id
- work_date
- start_time
- end_time
- project_id?
- reason
- approved_by?
- status
- substitute_days_generated

## Expense

### expense
- id
- employee_id
- usage_month
- submitted_at?
- status
- late_reason?
- locked_at?

### expense_item
- id
- expense_id
- usage_date
- type
- merchant
- amount
- project_id?
- trip_context?
- payment_method
- receipt_attachment_id?
- notes?

### expense_attendee
- expense_item_id
- employee_id

### expense_attachment
- id
- storage_path
- mime_type
- original_name

### expense_validation
- id
- expense_item_id?
- row_number?
- severity: ERROR | WARNING
- code
- message

## Asset / Secret Management

### asset
- id
- type
- manufacturer?
- model
- serial_number
- status

### asset_assignment
- id
- asset_id
- employee_id
- assigned_at
- returned_at?

### asset_transfer (Issue #19)
- id (request idempotency key)
- asset_id, assignment_id (the sender's exact open period)
- sender_id, recipient_id (distinct employees)
- handoff_date, optional memo
- state: PENDING | CONFIRMED | CANCELLED
- requested_at/by, confirmed_at or cancelled_at, resolved_by, forced
- participant names and type/model/serial snapshots

`asset_assignment.state` is generated from the existing period: ACTIVE while
`returned_at` is null, RETURNED after closing. A separate PENDING transfer represents
TRANSFER_PENDING without changing `asset.status` or prematurely changing the holder.
Only one open assignment and one pending transfer may exist per asset.

Assignments retain their original IDs, start/end dates and actor references. New
snapshot fields (type/model/serial) support own historical reads without exposing the
asset's future holder; `end_reason` distinguishes return, confirmed handoff and admin
correction. Closed periods cannot be rewritten/deleted. Existing historical snapshots
use metadata available at migration time; older metadata cannot be reconstructed.

Confirmation closes the sender period and starts the recipient period at the handoff
date in Asia/Seoul (clamped to the original start timestamp for same-day handoffs).
Confirmation time is recorded separately. Event types distinguish assignment, return,
status change, transfer request/confirmation/cancellation and administrative correction.

### windows_license
- id
- edition
- device_asset_id?
- product_key_encrypted
- assigned_employee_id?

### service_account
- id
- service_name
- login_id
- url?
- password_encrypted
- memo?
- visibility_policy?

## HR Operations

### onboarding
- id
- employee_id
- started_at
- completed_at?

### onboarding_task
- id
- onboarding_id
- type
- status
- memo?

### onboarding_task_owner
- onboarding_task_id
- employee_id

### offboarding
- id
- employee_id
- resignation_date
- resignation_letter_attachment_id?
- resignation_reason_encrypted?
- unused_leave_checked
- completed_at?

## Company / Messaging

### announcement
- id
- title
- body
- author_id
- published_at

### family_event
- id
- employee_id
- category
- event_date
- title
- body
- created_at

### birthday_email_template
- id
- year
- subject_template
- body_template
- updated_by
- updated_at

### audit_log
Use for sensitive/admin writes.
- id
- actor_id
- action
- entity_type
- entity_id
- metadata_json
- occurred_at

## Employment contracts

- `employment_contract_template`: immutable named revisions, encrypted body, creator/time.
- `employment_contract`: Employee Master FK, immutable name/department/title/email/hire-date
  snapshot, state, current version, server timestamps and completed PDF path/SHA-256.
- `employment_contract_version`: append-only encrypted terms/body, version, SHA-256, actor/time.
  Terms are kept together in the encrypted version; no plaintext salary term table.
- `employment_contract_signature`: one employee and one company consent per contract,
  auth actor, server timestamptz, exact version/hash and evidence protocol identifier.
- `employment_contract_event`: append-only state/audit events without sensitive content.
- Templates and versions are never overwritten; revision creates the next version and
  returns an unsent contract to DRAFT. Once sent, body edits require cancellation and a
  new contract. COMPLETED, CANCELLED and DECLINED are terminal.

Signature evidence v2 additionally freezes the DB-authenticated email, Google provider
and validated auth session UUID. These values cannot be supplied to signing RPCs.
Historical v1 evidence is preserved without fabricated backfill.

### Company seals

`company_seal` is an immutable uploaded-image version (private object path + SHA-256,
company/representative names, uploader/time), with mutable ready/active flags and at
most one active row. `company_seal_event` is append-only. Company signatures snapshot
`company_seal_id`, `company_name`, `representative_name` at signing, so PDF retries
use the original image after replacement. Older signatures are not backfilled.
See `EMPLOYMENT_CONTRACT_DELIVERY.md` for lifecycle and recovery.

### Expense Grid evolution (Issue #23)

`expense_account_category` provides the controlled workbook vocabulary (including the
pre-existing OTHER fallback). Item evidence links are retained for compatibility; submission enforces at least one
ready active monthly claim attachment. Full-snapshot bulk save validates claim/item versions and
versioned deletions under a transaction lock. No persistent draft domain/table is added.
SUBMITTED items remain editable until the existing payment/lock cutoff; LOCKED/PAID are read-only. See `ISSUE_23_DELIVERY.md`.

## Expense monthly attachments — Issue #26

Monthly claim attachments replace per-item evidence requirements in the primary Grid.
Submission requires at least one ready active claim attachment. Existing item links
remain for compatibility. Grid and attachment edits follow the same existing payment/lock
window. See `ISSUE_26_DELIVERY.md` for limits, removal semantics, security and UX.

### Expense payment cards — Issue #28

`expense_payment_card` stores employee-owned issuer, nickname, last4, active status,
version and server timestamps. No PAN/CVC/PIN or provider integration. There is no hard
remove API: deactivation preserves references. The checked own-card RPC records
REGISTER/UPDATE/DEACTIVATE audit events without card values.

`expense_item.payment_card_id` is nullable for historical compatibility; cash requires
null. `payment_card_label` is a DB-generated identification snapshot. The same card
retains its original snapshot across edits; selecting a different card snapshots that
card. Renaming/deactivating a card never rewrites existing expense items. Existing
migrations/data are not rewritten or backfilled with invented card IDs.

### Employee HR documents — Issue #33

employee_hr_document contains employee/type, filename/MIME/size, logical path/SHA-256,
optional issue/expiry dates, per-type version, actor/time, ready and archive timestamps.
New uploads never overwrite versions; archive preserves metadata and original bytes.
employee_hr_document_event is append-only, recording upload/view/download/archive without
sensitive content. See ISSUE_33_DELIVERY.md for publication, scope and recovery limits.

### Employment certificates

`hr_certificate`: auth-derived employee request, simple lifecycle, immutable approval
snapshot/company seal reference, private PDF path/hash and DB timestamps.
`hr_certificate_event`: append-only request/review/issue/cancel/download audit.
`hr_certificate_setting`: optional verified company address/registration, snapshotted
on approval. Existing `company_seal` image versions are reused without raw access
expansion. See `ISSUE_32_DELIVERY.md`.

### Holiday calendar — Issue #4 Phase 4B first slice

`holiday_year` records verified-year coverage, source/version and calendar revision.
`holiday_calendar` holds statutory/substitute dates and versioned company dates;
`holiday_event` is a client-immutable administrative change trail. Removal deactivates
company rows. `leave_request.work_dates` and `calendar_version` freeze new-request
calculation; existing approved rows remain untouched. See `PHASE_4B_HOLIDAYS.md`.

### Leave source allocation and birthday

`leave_source` records immutable confirmed grant provenance and validity. Ledger source
FKs preserve bucket/year identity; `reversal_of` uniquely identifies the original
deduction. Birthday requests have a separate benefit year and a pending/approved
uniqueness constraint. See `PHASE_4B_SOURCES_BIRTHDAY.md`.

## 프로젝트 이월 후보 검토

`leave_carryover_case` (직원/연도 고유, 상태/version), append-only `leave_carryover_evidence`, `leave_carryover_review_event`. 원장 부여/차감 없음. [정책과 검증](PHASE_4B_CARRYOVER_REVIEW.md).

## Issue #63 — Project and independent career additions

- `project.archived_at`: preserve referenced official project identities.
- `project_contract`, `assignment_month`: explicit nullable entered contract amounts/VAT/reference and monthly M/M/person amount, version checked atomic batch save. No inferred proration or financial calculation.
- `project_contract_document`: private append-only versioned object metadata; service transport after CEO reauthorization, size/type/hash checks. `project_commercial_event` and `project_commercial_revision` preserve audit metadata and restricted revisions.
- `career.project_id`/prior project name plus own dates: official assignment is optional legacy provenance, never synchronized. Existing linked records retain known dates as a one-time snapshot marked for review; unknowns remain unknown.
- `career_profile`: bounded education/employment/certificate/tag arrays, first IT start, update request and self-confirmation version/timestamps. Official assignment and private HR records are not modified.
- Four additive local migrations; actual application and import require separate approval. See `ISSUE_63_CAREER.md` and `ISSUE_63_MIGRATION_PREVIEW.md` for export and synthetic dry-run boundaries.

### Master review follow-up (PR #65 baseline)

- Organization responsibility uses nullable `organization.responsible_employee_id` and `responsible_since`. Both are specified together; changing them records previous/current values in the existing audit log. This is organizational context, never an application-role grant.
- `project_contract.start_date/end_date` are nullable contract periods, distinct from contract date and official Assignment dates. Commercial revisions preserve these values; old import payloads without period fields preserve existing dates.
- `project.catalog_visible` controls new personal Career selection. Existing personal references remain readable/editable when a project is hidden. New hidden-project references are rejected by DB trigger. Only CEO can change publication through a version-checked RPC.
- `review_legacy_expense_project` lets CEO approve an initial link or correction with expected previous project and a reason. It reuses the migration batch snapshot/lock and append-only mapping event (previous project + actor), changing no original transaction, amount or provenance. Rollback retains mapping evidence. Offline import remains owner-only.

## Issue #67 — 확인된 급여 기록과 퇴직증명서

`payroll_record`는 Employee FK, 귀속월, 구분, 원본 식별번호, 검토상태와 암호화된 총액/실지급액/실지급일/적용일/근거를 보관한다. `supersedes`의 unique FK는 하나의 이전 버전에 정정이 두 번 갈라지는 것을 차단한다. 최초 월 급여는 직원·월 고유이며, 상여·성과급의 `included_in`은 동일 직원/월의 급여를 가리킨다. 포함 상여 및 연봉 변경은 월 총액에 중복 합산하지 않는다. 포함 상여의 실제 지급액은 연결된 월 급여 원본에만 기록하여 중복 집계를 차단한다. 실제 송금·세금 계산·근로조건 변경을 실행하지 않는다.

기존 `hr_certificate`에 `certificate_type`을 추가한다. 기존 행은 EMPLOYMENT이며 RETIREMENT 요청과 승인 시 기존 `operation_case.resignation_date` 및 INACTIVE를 확인한다. 승인 snapshot에 퇴사일을 고정하고 기존 private PDF/직인/불변 상태/감사 이력을 재사용한다.

## Issue #67 추가 정정 — 2026-12-02

근거: [Product Owner 정정](https://github.com/Naeun-Ouh/dxt-hr/issues/67#issuecomment-7331171544). 충돌하는 이전 행별 경비 프로젝트 입력 설명보다 우선합니다.

expense_claim에 project_related boolean과 project_id nullable FK를 추가한다. 관련 여부와 FK 존재가 일치해야 하며, 선택 해제는 Set 연결만 제거한다. expense_item.project_id는 기존 이력용으로 보존하고 신규 행별 지정은 차단한다. expense_item.raw_amount는 신규/변경 유류 계산 원본을 보존하며 vehicle_travel_detail.calculated_total도 유지한다.

save_expense_set은 기존 save_expense_grid를 같은 트랜잭션에서 호출하고 소유권·공개 여부·버전·수정 마감·감사 기록을 유지한다. expense_project_options는 공개 ID/명칭과 본인의 투입기간만 반환한다. expense_assignment_status는 본인 또는 EXPENSE_MANAGE가 허용된 claim의 판정만 받는다.

project_contract.amount와 assignment_month.amount는 기존 canonical 숫자 문자열을 PostgreSQL numeric으로 변환한다. null·기존 소수 값·과거 revision snapshot은 보존하며 숫자 범위/소수 자릿수 제약을 유지한다. 표시 문자열은 DB에 저장하지 않는다. 경비는 기존 정수, 급여는 암호화된 JSON 안의 숫자를 유지한다. 정확한 소수 계산을 위해 애플리케이션의 계약 도메인에서는 canonical 문자열로 전달한다(API JSON 숫자 문자열에 쉼표 없음).

Migration: 20261201131138_retirement_certificates.sql 이후 20261202031854_expense_set_project_money.sql. 로컬 합성 검증만 수행하며 hosted 적용 없음.

## PO 잔여 구현 저장 변경

신규 테이블 없음. `20261202100419_owner_policy_completion.sql`은 20261202031854 다음에 적용한다(이번 작업은 로컬 합성 검증만). payroll 권한 함수의 활성 CEO 조건을 바꾸고 기존 grant/데이터는 변경하지 않는다. 신규 계약 RPC의 KRW 정수/VAT 검사와 employee placement 전용 version RPC를 추가한다.

career_profile의 education/prior_employment/certificates는 기존 text[]를 JSONB 반복 항목 배열로 보존 변환(name/detail/start/end/level). 기존 문자열 내용은 name으로 그대로 보존한다. role_tags/skill_tags 및 원본 Employee FK/버전/확인 이력은 유지한다. first_it_precision, career.date_precision은 DAY/MONTH로 기존 날짜는 DAY 보존. career.customer_name은 개인 입력, archived_at은 본인 보관. 공식 Assignment 수정/원본 Profile Import 없음. DB는 배열 크기·항목 길이·월 형식·역전·소유권·버전을 검사한다.

급여 encrypted_payload 안의 선택 base/hardship/bonus는 숫자 또는 null이다. 기존 payload에 없는 구성액은 미확정으로 표시하며 총액에 중복 가산하지 않는다. 공식 투입은 기존 employee_id와 귀속월 교집합으로 조회만 한다.
