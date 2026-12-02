# UI Implementation Contract

## Brand

- Preserve current Figma visual language.
- DXT brand primary currently represented in the design around RGB(79, 70, 229) / #4F46E5-like indigo.
- Use brand color selectively:
  - primary CTA
  - active sidebar
  - active tabs
  - links/focus/selected controls
- Destructive = red
- Warning = amber
- Success = green
- Main surfaces = white/light gray

If an official DXT logo color asset is later provided, replace the generic primary token with that official color.

## Layout

- Desktop primary width: 1440.
- Left sidebar around 240 px.
- Content is spacious, table-centric for admin.
- Do not re-introduce global search or notification bell in MVP unless product scope changes.

## Role-aware sidebar

Base Employee:
- Home
- Employees
- Organization
- Career
- My Projects
- My Leave
- Team Calendar
- Leave Requests
- My Expenses
- Expense Entry
- Excel Upload
- My Equipment
- Announcements
- Family Events

Team Leader adds:
- Team Project View
- Leave Approval

Expense Admin adds:
- Expense Management

IT Admin replaces personal asset-only navigation with:
- Equipment Management
- Windows License
- Account Management

Admin/CEO:
- Full administration set

## Important states from Figma

### Leave
- Leave overview with bucket breakdown.
- Past-date request reveals required late-request reason.
- Birthday half-day outside ±7 days requires project exception reason.
- Approval table truncates reason; drawer shows full reason.
- Reject opens confirmation; reason optional; employee must submit new request.
- Team calendar never shows leave reason to peers.

### Expense
- Excel flow: Upload → Validate → Review Problems → Register.
- Error blocks registration.
- Warning does not block unless explicitly specified by policy.
- Duplicate warning copy should remain friendly.
- Expense Admin has no reject action.

### Sensitive data
- HR Private is a separate area/tab and should not render at all without permission.
- Product keys/passwords are masked by default.
- Reveal action must be permission-checked server-side.

## Empty states

Implement at minimum:
- no active project
- no expense this month
- no assigned equipment
- no carryover leave
- no pending leave approvals
- no onboarding tasks
- no family events / announcements

## Tables

- One-line truncation for long reasons/notes.
- Detail drawer/page for full content.
- Do not encode state using color alone; include text/icon label.

## Figma reference frames

Use frame numbers 01–38 in the linked DXT HR Figma file as implementation references.

## Employment contracts

Reuse the shared shell, employee table, profile facts and white detail surfaces from
Figma frames 02/08/34. `/contracts/me` shows only own contracts. `/admin/contracts`
shows operational metadata and, for private HR administrators, searchable Employee
Master selection (name/department/title/email), templates and individual/bulk creation.
Employee detail adds a scoped 근로계약 tab. Detail shows immutable snapshot, versioned
preview, deliberate consent, stage dates (Asia/Seoul), audit trail and private PDF link.
Actual mounted employee views record first_viewed_at; link prefetch does not.
Sending makes the request available in-app. Automatic Gmail and cron remain disabled.

Contract UX follow-up: existing Figma HR-private detail (node `43:2`) supplies the
shell, typography, indigo/gray surfaces and main/rail hierarchy. The user-requested
contract-specific A4 document, progress summary, signing rail and company seal
management extend that style. Existing Figma shell assets are reused. Screenshots
in `docs/screenshots/contracts-*` use synthetic data and TEST seal images.

## Asset handoff extension (Issue #19)

Preserve Figma frames 22/23 and the existing cards, table, notices and shared shell.
`/assets/me` separates 현재 장비, 인계 확인 대기 중, 받을 장비 and 과거 장비.
Pending outgoing equipment is removed from the current-use section until resolved;
show “인계 완료 / 상대 확인 대기”. Incoming equipment offers deliberate 인수 확인.
Admin asset detail adds transfer participants, requested/handoff/confirmed dates,
force-confirm/cancel controls and full assignment/event history. Use 현재 보유자 or
지급자, not legal-ownership terminology.

## Expense Grid — Issue #23

The monthly `/expenses` Grid supersedes the upload/form-first primary UX described above.
Excel is a menu (template / import into working copy / saved export). Explicit bulk save
precedes evidence attachment and submission. Submitted claims retain editing through the payment/lock cutoff. Locked/paid, expired
payment periods and admin review use read-only controls. Existing form/import URLs are compatibility surfaces, not sidebar
entries. See `ISSUE_23_DELIVERY.md` for keyboard/paste, validation and screenshot evidence.

## Expense monthly attachments — Issue #26

Monthly claim attachments replace per-item evidence requirements in the primary Grid.
Submission requires at least one ready active claim attachment. Existing item links
remain for compatibility. Grid and attachment edits follow the same existing payment/lock
window. See `ISSUE_26_DELIVERY.md` for limits, removal semantics, security and UX.

## Compact enterprise workspaces — Issue #29

The user-approved Issue 29 direction supersedes the earlier spacious layout and
Ant-first reference: DaouOffice composition/density, DXT identity and original
components. See `ISSUE_29_DESIGN.md`. Preserve the existing Figma assets, brand,
capability-filtered navigation and domain-specific A4 contract surface.
Use 208px desktop navigation, 20px page inset, 16px page gaps and 32–36px controls.
Toolbars sit next to tables, summaries are small, secondary work uses native
Modal/Drawer or RowExpansion. URL-backed employee tabs preserve scope checks.

### Expense contextual UX — Issue #28

Reuse v2 Modal/Drawer and the existing compact monthly workspace. Validation opens
inline reasons; Excel preview is isolated until explicit Grid application. Replace
ordinary-row 상세 with 이동 상세 입력/수정 or 참석자 설정 only where applicable.
Own-card management stays in a compact Drawer. Grid payment/notes controls and the
renamed 영수증 증빙파일 업로드 area extend only the expense surface.

### Employee HR card — Issue #33

Use the compact v2 employee header/tabs and shared Modal for private HR document uploads.
인사정보 integrates the existing masked/reveal panel. 인사서류 uses a dense table with
versions, dates, state and explicit view/download/archive actions. Self view exposes only
own allowed documents; management/history controls and private fields remain scoped.

### Employment certificates — Issue 32

Reuse DXT v2 PageHeader, WorkToolbar, FilterPopover, DataTable, SummaryStrip and native
Modal. Own employee card links to certificate requests; HR uses a compact queue with
local search/status/date filters. Existing company stamp management is shared. Issued
PDF is a formal Korean document with frozen employee/company data and embedded stamp.

### Holiday/workday workspace — Issue #4

Use the compact v2 toolbar/table and shared Modal at `/admin/holidays`; official dates
are read-only, company dates have explicit edit/remove actions. Display verified-year
coverage and source. Leave preview excludes weekends/holidays and blocks unsupported
years with an actionable notice. A changed pending calculation requires resubmission;
no silent change to approved leave or ledger. See `PHASE_4B_HOLIDAYS.md`.

### Leave source and birthday follow-up

Reuse compact leave summaries/tables and existing request/approval controls. Present
대체휴가 → 이월연차 → 당해연차, provenance, validity and exact-source cancellation.
생일 반차 is a distinct request option with AM/PM and optional project exception reason.
Show policy-confirmation notices only for unresolved birthday edges. See
`PHASE_4B_SOURCES_BIRTHDAY.md`.

## 프로젝트 이월 검토

DXT v2 compact toolbar/table/modal 사용. 관리자 근거 등록→검토→정정, 직원은 본인 상태만 표시. 후보 확인과 실제 잔여 휴가 이월 지급을 명확히 구분한다. 고정 상한/만료/자동 원장 처리는 추가하지 않는다.
## 입퇴사 업무 통합

`/admin/lifecycle`은 compact 검색/업무/상태 toolbar와 작업 table, 직원 상세는 checklist와 관련 업무 rail을 제공한다. 기존 task 편집/완료 흐름에 연결하며 자동 완료/새 업무 정책을 추가하지 않는다. [세부 범위](ISSUE_35_LIFECYCLE.md).

### Issue #67 — 급여·퇴직증명서

급여는 기존 PageHeader/SummaryStrip/WorkToolbar/DataTable/Modal을 재사용한다. 월별 확인 총액과 실지급 미확인을 구분하고 정정 전 이력을 선택해 본다. 퇴직증명서는 기존 관리자 발급 목록/모달에 통합하며 별도 업무 화면이나 비활성 로그인 경로를 만들지 않는다. Figma 기존 HR 화면과 #29의 DXT v2 compact 밀도를 유지한다.

## Issue #67 정정 — 제출 Set 및 공통 금액

월 경비 상단에서 프로젝트 관련 여부와 검색·선택을 한 번 제공한다. 행별 공식 프로젝트 선택은 제거하며 기존 원본 참조는 보존한다. 금액은 `MoneyInput`/`formatMoney`로 천 단위 쉼표와 오른쪽 정렬을 적용하고 M/M·횟수·날짜는 제외한다. 입력 오류는 정상값을 0으로 바꾸지 않으며 서버/DB 검증을 유지한다.
