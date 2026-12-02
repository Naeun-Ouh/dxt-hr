# DXT v1 Business Rules

## Leave

### Annual leave
- Company uses fiscal/calendar-year basis.
- Under 1 year: monthly accrual behavior aligned to current Handysoft operation.
- 1+ year: statutory tenure-based additional leave applied.
- Standard expiry: December 31.
- Admin manual adjustment allowed: +N / -N, reason required, ledger record required.
- Do not model leave as only a mutable balance.

### Deduction priority
1. Substitute leave
2. Carried-over annual leave
3. Current-year annual leave

### Project-based carryover
- On November 30, employees actively assigned to a paid external customer project become carryover candidates.
- If the project ends during December, remaining leave should first be used after project end.
- Only unused balance remaining at December 31 carries.
- If project continues through year-end, remaining leave may carry.
- No fixed carryover day cap.
- Carried-over leave should be used first after project end.
- No hard 30/60-day post-project expiry in v1; keep nudging until used.

### Leave request
- Employee submits; Team Leader approves/rejects.
- Bulk approve/reject supported.
- Team Leader's own leave auto-approves.
- Same-day leave allowed.
- Past-date leave allowed; "미리 신청하지 못한 사유" required.
- Approved leave cannot be deleted by employee; Team Leader/Admin may cancel/delete.
- Full-day, AM half-day, PM half-day. No hourly leave.
- Team members may view same-team leave schedule.
- Leave reason visible only to Team Leader/Admin.

### Birthday half-day
- 0.5 day, AM or PM.
- Normal window: birthday ± 7 days.
- Weekend/public holiday birthday still uses same window.
- Outside-window exception allowed when project prevented use; exception reason required.
- Unused birthday half-day expires and does not accumulate year-to-year.

### Weekend work → substitute leave
- Employee may register retroactively.
- Team Leader approval required.
- 4+ hours = 0.5 day.
- 8+ hours = 1 day.
- Max 1 day.
- Default validity through December 31.
- If project prevented use, carryover follows annual-leave logic.

### Holiday calendar
- Saturday/Sunday non-working.
- Korea statutory/substitute holidays auto apply.
- Admin may add company-designated holidays.
- No employee-specific or customer-specific calendars in v1.

## Projects

- "Project" means paid external customer contract work only.
- Internal R&D is excluded.
- One employee may be assigned to multiple projects concurrently.
- CEO/Admin create/edit assignments.
- Employee views own assignments.
- Fields: customer, project name, start, end, PM, role, work location.
- Extension preserves history; do not silently overwrite original end date.
- Annual utilization = unique period in the year covered by one or more paid projects, with overlap counted once.
- Do not use annual utilization for leave carryover.
- Exact denominator remains unresolved; do not silently lock to calendar days vs working days until confirmed.

## Career

- Employee writes own career.
- No admin approval.
- Can be created while project is ongoing.
- Prefer selection from actual Project list.
- Auto-populate customer/project/period from assignment.
- Employee adds job/function, role, responsibilities, tech/experience tags.
- Former employee career remains company data.

## Expense

### Flow
- Direct entry + Excel bulk upload.
- Official Excel template download.
- No Team Leader/PM approval.
- Expense Admin reviews all submissions and exports Excel for accountant.
- Usage month = calendar month.
- Submission deadline = first weekend of following month.
- Payment date = 15th.
- Late submission allowed with warning.
- 2–3 month retroactive claim allowed but reason required.
- Employee can edit until 15th; after payment period locks read-only.
- No in-system reject workflow.

### Validation
- Structural/schema/type errors = ERROR and block registration.
- Policy/suspicion issues = WARNING and may still submit unless explicitly noted.
- Duplicate suspicion key: employee + date + merchant + amount.
- Duplicate is warning only.
- Receipt/proof mandatory.
- Combined PDF is acceptable.

### Meal / dining
- Non-project overtime meal: ₩10,000 cap; overage warning, user corrects.
- Team dining subsidy: ₩30,000 per attendee per month.
- One submitter, all attendees must be listed.
- Each attendee’s monthly allowance cannot be reused beyond remaining allowance.
- Overall claim over combined allowance may warn and still submit.

### Other
- Equipment purchase requires CEO agreement as company policy, no separate approval workflow in system.
- Taxi is allowed with CEO approval in policy; no approval checkbox/workflow.
- No lodging cap.
- No rail/air class restriction.
- Personal card indicator required; no corporate card workflow.

## Assets

- Managed: Notebook, Desktop, Monitor, External Drive.
- Mouse/keyboard not normally managed.
- States: 사용중 / 보유 / 수리 / 분실 / 폐기.
- Track current holder and assignment history.
- Employee-to-employee transfer does not require approval.
- No hard offboarding block due to unreturned asset.
- Serial Number is the primary physical identifier.
- No generated DXT asset number required.

## Windows / Accounts

### Windows
- Existing product keys migrate.
- Full key visible only to IT Admin.
- Default masked display.
- No cost tracking, renewal alerts, or SaaS subscription management.

### Account management
- Store service name, login ID, URL, encrypted password, memo.
- Password masked by default.
- Authorized roles may reveal.
- Never store plaintext passwords.

## Onboarding

Checklist:
- Gmail
- Notion
- Microsoft 365
- Device
- Windows
- Business Card
- Leave Setup
- Company Guide

- Task can have multiple owners.
- Do not pre-create employee account before joining.
- No completion percentage dashboard required.

## Offboarding

- Manual Admin process.
- Store resignation date and resignation letter.
- Unused leave check included.
- Employee retained as INACTIVE.
- No complex approval workflow.
- No automatic SaaS disabling.
- No automatic asset retrieval.
- Resignation reason/document access: CEO only.

## Birthday email

Automatic birthday email delivery is deferred from the active v1 scope.
- Keep birthday data/privacy support.
- Do not require Gmail delivery for current operation.
- Existing mail implementation may remain dormant for later reactivation.
- No lunar birthdays.

## Family events

Categories:
- Own marriage
- Family marriage
- Childbirth
- Condolence

- Employee registers event.
- Automatic CEO email notification is deferred from the active v1 scope.
- Employee may also publish on family-event board.
- Family-event leave is separate from annual leave.
- Do not mass-email all employees.

## Expense lifecycle clarification — Issue #23

The Grid preserves the existing post-submission edit window: SUBMITTED remains editable
through its payment date (15th, Asia/Seoul), unless locked or paid earlier. LOCKED/PAID,
locked_at, and an elapsed payment_date make it read-only. Drafts may be saved before
evidence is attached; submission requires at least one ready monthly attachment. Payment dates,
deadline, retroactive reasons, warning/allowance rules and no-approval policy are unchanged.

## Expense monthly attachments — Issue #26

Monthly claim attachments replace per-item evidence requirements in the primary Grid.
Submission requires at least one ready active claim attachment. Existing item links
remain for compatibility. Grid and attachment edits follow the same existing payment/lock
window. See `ISSUE_26_DELIVERY.md` for limits, removal semantics, security and UX.

### 확인된 이월 사용기간 (Issue #35 / PR #39 검수)
이월연차는 수령 연도 12월 31일까지 사용할 수 있으며, 대체휴가는 당해 연차와 같은 연간 사용기간을 적용한다. 사용기간이 지난 재원은 사용 가능 잔액에서 제외하지만 원장 금액을 자동 소멸하거나 임금과 상계하지 않는다. 기존 재원의 사용기간은 근거 확인 전 미확정으로 표시한다. 신규 이월 부여의 연도는 수령 연도이다.

## Issue #67 추가 정정 — 2026-12-02

근거: [Product Owner 정정](https://github.com/Naeun-Ouh/dxt-hr/issues/67#issuecomment-7331171544). 충돌하는 이전 행별 경비 프로젝트 입력 설명보다 우선합니다.

Set 프로젝트 선택은 투입 증거가 아니다. 사용일별 본인 Assignment를 확인하고 기간 외/확인 불가를 표시한다. 프로젝트 선택으로 비투입 야근식대 경고를 회피하지 않는다. 기존 행 프로젝트 연결·혼합 프로젝트·LEGACY 원본은 보존하고 Set 금액을 프로젝트 실적으로 단정하지 않는다.

신규/변경 유류비(전기차 충전비 포함, 기존 FUEL 분류)는 편도금액×횟수의 원본을 보존하고 10원 미만 절사를 적용한다. 이는 PO 댓글의 추천 구현 기본값이며 별도 반올림 지시를 받은 것으로 표시하지 않는다. 청구액은 10원 단위여야 한다. 통행비·식대·기타 영수증 금액에는 확장하지 않는다. 기존 지급/LEGACY 거래에 소급 변환하지 않는다.

금액 표시의 쉼표는 저장 정책 변경이 아니다. 공란/null은 미확정, 0은 실제 0이며 기존 상한·음수 제한·정정 절차를 유지한다. 소수 원본은 유지하고 화면 포맷을 이유로 반올림하지 않는다. 경비 제출·첨부·지급일 수정 창·잠금 정책은 그대로다.

## Issue #67 확정 PO 후속 정책 — 2026-12-02

[최신 지시](https://github.com/Naeun-Ouh/dxt-hr/issues/67#issuecomment-7341678503)가 이전 미확정 설명보다 우선한다. 직원 목록은 소속·직책 Select를 제공하되 계정 권한을 부여하지 않는다. 조직 상위·책임자·적용일은 기존 CRUD와 순환 방지를 재사용한다. 신규 계약금액은 KRW 정수, 금액 입력 시 VAT 명시 확인이며 기존 소수/UNKNOWN은 유지한다. 월 M/M·금액은 원본 기반 수동 입력이다.

급여는 CEO 전용이며 비CEO의 기존 grant도 무효다. 기본급/Hardship/총액에 포함된 상여/총액/실지급은 원본 확인값만 암호화 저장하고 구성액을 총액에 다시 더하지 않는다. 직원·귀속월 공식 Assignment 조회는 참고이며 지급 사유를 자동 확정하지 않는다. 현재 파일 업로드 기능은 추가하지 않고 원본 식별 근거를 기록하며 Export 역시 CEO만 허용한다.

Career는 직원 직접 입력 반복 양식·월 날짜·길이/기간 서버 검증을 사용한다. 공식 투입과 독립이며 삭제는 보관이다. 과거 PPTX/Profile 후보 전체(212행 포함) 및 이관 계획은 제외, PPTX Export는 범위에서 제거하고 Excel만 유지한다. 원본/실제 자가작성 Career/Assignment를 삭제하지 않는다.

경비 프로젝트는 제출 Set 1회 선택과 공통 금액 UI를 유지한다. 투입기간 자료가 없으면 UNKNOWN, 확인된 빈 기간은 OUTSIDE다. 유류/충전은 허용된 정수 편도금액×횟수를 정확히 곱한 뒤 10원 미만 절사하고 원본 계산을 보존한다. 통행비·과거 지급액은 변경하지 않는다. 운영 DB·Import·계정 grant·merge·배포·Gmail/cron 활성화 없음.
