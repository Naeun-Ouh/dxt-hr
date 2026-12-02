# Route Map

Suggested Next.js route map.

## Employee/common

- `/` — role-aware dashboard
- `/people`
- `/organization`
- `/career`
- `/career/new`
- `/projects/me`
- `/leave`
- `/leave/request`
- `/leave/team-calendar`
- `/leave/requests`
- `/leave/weekend-work`
- `/expenses`
- `/expenses/new`
- `/expenses/upload`
- `/assets/me`
- `/announcements`
- `/family-events`
- `/family-events/new`

## Team Leader

- `/leave/approvals`
- `/projects/team`

## Expense Admin

- `/admin/expenses`

## IT Admin

- `/admin/assets`
- `/admin/windows-licenses`
- `/admin/accounts`

## Admin / CEO

- `/admin/employees`
- `/admin/employees/new`
- `/admin/employees/[id]`
- `/admin/employees/[id]/private`
- `/admin/projects`
- `/admin/projects/[id]`
- `/admin/resources`
- `/admin/leave`
- `/admin/holidays`
- `/admin/onboarding`
- `/admin/offboarding`
- `/admin/settings/birthday-email`

## Route behavior

- Navigation rendering and server-side authorization must both enforce permissions.
- Do not rely on hidden navigation alone for security.

## Employment contracts

- `/contracts/me`, `/contracts/me/[id]` — own contracts and employee signature.
- `/admin/contracts`, `/admin/contracts/[id]` — scoped management, preview and CEO signature.
- Employee detail `?tab=contracts` — own or contract-manager history only.
- `/api/contracts/[id]/pdf` — current authorization rechecked; private, no-store download.

- `/admin/contracts/seals`: ADMIN/CEO company seal upload, replacement, deactivation,
  private preview and preserved upload history (`EMPLOYMENT_CONTRACT_MANAGE`).
- `/api/contracts/seals/[id]`: manager-authorized PNG preview; private, no-store;
  no employee access or permanent object URL.

- Employee `?tab=private`: existing PRIVATE_HR_ACCESS masked/reveal panel.
- Employee `?tab=documents`: own allowed or private-HR document collection.
- `?tab=documents&history=1`: private-HR archive/history view only.
- `/api/hr-documents/[id]`: authorized private preview; `?download=1` downloads.

- `/certificates/me`: own employment certificate requests/downloads.
- `/admin/certificates`: HR_CERTIFICATE_MANAGE review/issue/settings workspace.
- `/api/certificates/[id]/pdf`: reauthorized private/no-store PDF download.

## 프로젝트 이월 검토

- `/leave/carryover`: EMPLOYEE_ACCESS, 본인 상태/사용 안내
- `/admin/leave/carryover`: LEAVE_MANAGE, 기준일 근거 및 검토 이력
- `/admin/lifecycle`, `/admin/lifecycle/[id]`: ONBOARDING_MANAGE 입퇴사 업무 통합. 각 연결 도메인은 자체 capability/RLS 재검증.

## Issue #67 current implementation

- `/admin/payroll`: 활성 CEO 전용 월별 기록/이력/Export·공식 Assignment 참고. 비CEO 기존 grant로 접근 불가.
- `/api/payroll/export?period=YYYY-MM`: 동일 권한으로 월별 Excel, private/no-store.
- `/admin/certificates`: 기존 화면에 관리자 퇴직증명서 요청 추가; 별도 퇴사자 로그인 경로 없음.
- `/`는 My Page이며 현재 메뉴의 기준은 `src/lib/workspaces.ts`. 초기 own/team official project URL은 최신 #63 CEO-only 권한을 따른다.

## PO 잔여 요구사항 반영

기존 URL 유지: `/admin/employees` 목록의 소속·직책 Select, `/organization` 상위 조직/책임자, `/admin/projects/:id` 신규 KRW/VAT 확인, `/career` 반복 프로필·월별 개인 경력, `/admin/career` 기존 승인 조회·Excel. 새로운 업무 화면이나 공개 다운로드 경로는 추가하지 않습니다.
