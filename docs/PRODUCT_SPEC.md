# Product Spec — DXT People & Operations

## Purpose

Replace fragmented internal HR/operations workflows currently spread across Notion, Excel, Wanted Space/Handysoft, Gmail, and spreadsheets.

## Primary users

- Employee
- Team Leader
- Division Head
- Expense Admin
- IT Admin
- Admin
- CEO

One person may hold multiple roles.

## Core modules

### People
- Employees
- Organization
- Career

### Project
- My Projects
- Project Management
- Resource / Assignment View

### Leave
- My Leave
- Leave Request
- Team Leave Calendar
- Team Leader Approval
- Weekend Work / Substitute Leave
- Admin Leave Management
- Work Calendar / Holidays

### Expense
- My Expenses
- Direct Entry
- Excel Upload
- Validation Review
- Expense Admin

### Asset
- My Equipment
- Equipment Management
- Windows License
- Account Management

### HR Operations
- Onboarding
- Offboarding
- HR Private

### Company
- Announcements
- Family Events
- Birthday Email Template

## UX principles

- Desktop-first, responsive.
- Clean B2B SaaS visual language.
- Use DXT brand color for primary actions and selected states.
- Avoid dashboard vanity metrics.
- Frequent employee actions should be 1–2 clicks.
- Tables for dense admin views.
- Friendly warnings, not punitive copy.
- Progressive disclosure for sensitive/policy details.
- Hide unauthorized navigation.
- Avoid complex electronic approval patterns where simple confirmation is enough.

## Figma frame map

Existing approved/current frame set includes:
01 Application Shell
02 Employee Table
03 Employee Form
04 Admin Dashboard
05–06 Employee Dashboard
07 Modal & Drawer Patterns
08 Employee Detail
09–12 Leave screens
12b Leave Approval Detail
13 Role-Based Sidebars
14 Project Management
15 Resource View
16 My Projects
17 Career
18–21 Expense
22–25 Asset / Windows / Accounts
26 Onboarding
27 Offboarding
28 Announcements
29 Family Events
30 Leave Admin
31 Work Calendar
32 Weekend Work
33 Project Detail
34 HR Private
35 Family Event Registration
36 Birthday Email
37 Validation & Edge States
38 Permission Matrix

## Issue #67 추가 정정 — 2026-12-02

근거: [Product Owner 정정](https://github.com/Naeun-Ouh/dxt-hr/issues/67#issuecomment-7331171544). 충돌하는 이전 행별 경비 프로젝트 입력 설명보다 우선합니다.

제출 Set(기존 월별 expense_claim) 상단에 프로젝트 관련 여부·공식 프로젝트 검색/단일 선택을 한 번만 제공한다. 개별 행에는 사용내역/출장 설명을 자유 입력하며 프로젝트 선택 열을 반복하지 않는다. 본인 투입 프로젝트를 우선 제안하지만 공개 프로젝트를 선택할 수 있다. 투입 사실은 사용일별 Assignment로 별도 확인한다. Grid/Excel Import는 현재 Set 설정을 사용하며 새 제출 절차·다중 프로젝트 배분은 추가하지 않는다.

모든 구조화된 금액 입력/조회는 공통 MoneyInput/formatMoney의 천 단위 구분자를 사용한다. 금액 외 M/M·횟수·날짜·코드는 변경하지 않는다. 근로계약의 자유 문서 본문·완료 PDF는 임의 재작성하지 않는다.

## Issue #67 확정 PO 후속 정책 — 2026-12-02

[최신 지시](https://github.com/Naeun-Ouh/dxt-hr/issues/67#issuecomment-7341678503)가 이전 미확정 설명보다 우선한다. 직원 목록은 소속·직책 Select를 제공하되 계정 권한을 부여하지 않는다. 조직 상위·책임자·적용일은 기존 CRUD와 순환 방지를 재사용한다. 신규 계약금액은 KRW 정수, 금액 입력 시 VAT 명시 확인이며 기존 소수/UNKNOWN은 유지한다. 월 M/M·금액은 원본 기반 수동 입력이다.

급여는 CEO 전용이며 비CEO의 기존 grant도 무효다. 기본급/Hardship/총액에 포함된 상여/총액/실지급은 원본 확인값만 암호화 저장하고 구성액을 총액에 다시 더하지 않는다. 직원·귀속월 공식 Assignment 조회는 참고이며 지급 사유를 자동 확정하지 않는다. 현재 파일 업로드 기능은 추가하지 않고 원본 식별 근거를 기록하며 Export 역시 CEO만 허용한다.

Career는 직원 직접 입력 반복 양식·월 날짜·길이/기간 서버 검증을 사용한다. 공식 투입과 독립이며 삭제는 보관이다. 과거 PPTX/Profile 후보 전체(212행 포함) 및 이관 계획은 제외, PPTX Export는 범위에서 제거하고 Excel만 유지한다. 원본/실제 자가작성 Career/Assignment를 삭제하지 않는다.

경비 프로젝트는 제출 Set 1회 선택과 공통 금액 UI를 유지한다. 투입기간 자료가 없으면 UNKNOWN, 확인된 빈 기간은 OUTSIDE다. 유류/충전은 허용된 정수 편도금액×횟수를 정확히 곱한 뒤 10원 미만 절사하고 원본 계산을 보존한다. 통행비·과거 지급액은 변경하지 않는다. 운영 DB·Import·계정 grant·merge·배포·Gmail/cron 활성화 없음.
