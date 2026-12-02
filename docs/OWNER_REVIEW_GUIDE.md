# 비개발자 일괄 리뷰 가이드 — Issue #67

코드 구축 검수 → 가상 데이터 UAT → 실제 원본 대사 → 운영 승인 순서입니다. 이 PR은 배포·운영 데이터 변경을 하지 않습니다. 화면 주소는 승인된 테스트 서버 주소 뒤에 붙입니다. 로컬 검증은 `http://localhost:3100`이며 서버를 실행한 동안만 사용할 수 있습니다. 아래 입력은 모두 가상 데이터입니다.

## 여기서 시작하세요 — 개발 지식이 없어도 되는 리뷰

설치나 소스 읽기부터 시작할 필요는 없습니다. 아래 순서로 읽고 화면 시연에서 정상/차단 결과만 확인하세요. 테스트 서버와 합성 계정은 검토 진행자가 준비하며 이 문서를 읽는 것만으로 운영 권한이 생기지 않습니다.

1. [기능 완료표](FEATURE_COMPLETION_MATRIX.md): 사용할 수 있는 기능과 대기 이유를 확인합니다.
2. [회사 업무규칙](BUSINESS_RULES.md): 경비·휴가·투입의 처리 기준을 확인합니다.
3. [권한표](PERMISSIONS.md): 직원/팀장/담당자/대표자가 볼 수 있는 범위를 확인합니다.
4. 아래 2·5절의 클릭 순서로 화면 시연을 봅니다. 민감 원본 대신 TEST 자료를 사용합니다.
5. [데이터 관계](DATA_MODEL.md): 직원·프로젝트·기간이 어떻게 연결되는지 확인합니다.
6. [사용자 결정사항](OWNER_DECISIONS.md): 확정 정책을 재질문하지 않고 운영 조건 7건만 확인합니다. 이미 제공한 원본은 다시 제출하지 않습니다.
7. 구현 근거가 궁금할 때만 [소스 지도](SOURCE_CODE_MAP.md)와 아래 6절을 봅니다. 코드 독해는 사용자 리뷰의 선행조건이 아닙니다.
8. 화면 확인과 결정사항 기록이 끝나면 아래 8절의 실제 환경 검증을 별도 승인합니다.

**용어:** Master는 직원·프로젝트의 기준 명단, UUID는 변경되지 않는 내부 식별번호, Ledger는 증감 이력 원장, RLS는 DB의 행별 접근 제한, CI는 자동 회귀 검사, UAT는 실제 역할의 업무 인수 검증입니다. CI PASS가 운영 데이터의 정확성이나 배포 승인을 뜻하지 않습니다.

급여·퇴직증명서 합성 스크린샷은 사용자 결정에 따라 비공개 로컬에서만 함께 봅니다. GitHub 게시 승인 요청은 종료되었습니다.

## 0. 시스템과 실행 환경

- [ ] [README](../README.md)의 시스템 목적과 [AGENTS](../AGENTS.md)의 금지 사항을 확인했습니다. 설치·실행은 검토 진행자 담당이며 사용자에게 개발 환경 설치를 요구하지 않습니다.
- [ ] 로컬 합성 Auth/DB 테스트, Supabase staging, 운영 환경을 구분했습니다. CI PASS는 실제 Google 계정·운영 Storage 검증을 대신하지 않습니다.
- [ ] Google 로그인 유지, Gmail/cron 비활성, 신규 급여 권한 미부여를 확인했습니다.

## 1. 기능·정책

읽기: [PRODUCT_SPEC](PRODUCT_SPEC.md) → [BUSINESS_RULES](BUSINESS_RULES.md) → [ROADMAP](ROADMAP.md) → [최신 승인 #67](https://github.com/Naeun-Ouh/dxt-hr/issues/67) → [기능 매트릭스](FEATURE_COMPLETION_MATRIX.md).

- [ ] #35: 기존 직원·조직·프로젝트·공식 투입·발생일/기간으로 연결합니다.
- [ ] #63: 공식 프로젝트·계약·투입은 대표자, 개인 Career는 직원 본인입니다.
- [ ] #26/#62: 일반 경비의 현재 정책을 과거 LEGACY 원본에 소급하지 않습니다.
- [ ] #4: 미확정 출근/원본 잔여를 추정해 연차를 부여하지 않습니다.
- [ ] #67: 급여를 기록하는 행위는 실제 지급이나 세금 계산이 아닙니다.

## 2. 메뉴·화면: 직원 → 팀장 → 경영지원/IT → 대표자

읽기: [ROUTES](ROUTES.md), [UI_IMPLEMENTATION](UI_IMPLEMENTATION.md), [Figma](https://www.figma.com/design/BL670ZpeySoSAhEZLgK62e/DXT-HR_AI?node-id=0-1). 실제 compact 메뉴는 [workspaces.ts](../src/lib/workspaces.ts)를 기준으로 합니다.

| 체크 | 역할 / URL / 클릭 순서 | 가상 입력 | 예상 결과 / 실패 판단 | 정책·테스트 |
|---|---|---|---|---|
| [ ] | 직원 `/` → 경비 → 행 추가 → 저장 | 월 내 사용일, TEST 사용처, 271818 | 271,818 유지; 미첨부 제출 차단; 타인 UUID는 조회 불가 | #26, [경비 브라우저](../tests/e2e) |
| [ ] | 직원 `/career` → 작성 → 공식 프로젝트 선택 | TEST 프로젝트, 개인 수행기간, SQL | 개인 Career만 변경, 공식 투입/금액 노출 없음 | #63, [career-profile](../tests/career-profile.test.ts) |
| [ ] | 직원 `/leave/request` → 날짜·반차 → 미리보기 | 합성 잔액이 있는 기간 | 주말/공휴일 제외·차감 재원 표시; 부족/미확정 차단 | #4, [leave](../tests/leave.test.ts) |
| [ ] | 팀장 `/leave/approvals` → 팀원 검토 → 승인 | TEST 팀원 요청 | 직속팀만 처리, 타팀 거부; 팀원 경비/계약/급여 열람 불가 | 권한, [통합 범위](../tests/integrated-scopes.test.ts) |
| [ ] | 경영지원 `/admin/employees` → 인사카드 | TEST 직원 | 기존 권한에 맞는 탭만 표시; HR Private 별도 | #33, [hr-documents](../tests/hr-documents.test.ts) |
| [ ] | IT `/admin/assets` → 상세, 직원 `/assets/me` → 인수 확인 | TEST 시리얼 | 수신자 확인 전 현재 보유자 유지, 과거 이력 보존 | #19, [asset-transfers](../tests/asset-transfers.test.ts) |
| [ ] | 대표자 `/admin/projects` → 계약/월별 투입 | 미확정 금액 빈칸, TEST 계약 | null 유지, 계약파일 버전/hash, 다른 역할 금액 차단 | #63/#66, [master-review](../tests/master-review.test.ts) |

## 3. 권한을 먼저 확인

읽기: [PERMISSIONS](PERMISSIONS.md), [서버 신원 확인](../src/lib/auth/access.ts), [권한 목록](../src/lib/permissions.ts).

- [ ] 직원 A 세션에서 B의 URL·UUID·파일 경로를 넣으면 제한됩니다.
- [ ] TEAM_LEADER는 팀원 계약·급여·HR Private·개인 Career의 포괄 권한을 얻지 않습니다.
- [ ] ADMIN/CEO도 다른 직원을 대신해 직원 서명하지 못합니다.
- [ ] 급여 READ/MANAGE는 활성 CEO만 허용하며 비CEO의 기존 명시 grant도 무효입니다. Career READ/EXPORT/MANAGE는 별도 명시 지정이며, 이번 작업에서 실제 계정 권한을 변경하지 않습니다.
- [ ] 다운로드는 서버 재검증, 비공개 Storage, `private, no-store`를 유지합니다.

## 4. 데이터 읽기

[DATA_MODEL](DATA_MODEL.md)과 [SQL 설명/원본 목록](SQL_MIGRATION_GUIDE.md)을 함께 읽습니다.

```mermaid
flowchart LR
  Organization --> Employee
  Employee --> Assignment
  Project --> Assignment
  Employee --> Career
  Project -->|ID·명칭 참조| Career
  Employee --> Expense
  Project -->|확정된 귀속| Expense
  Employee --> LeaveLedger
  Employee --> PayrollRecord
  Employee --> Certificate
```

- [ ] 공식 Assignment와 개인 Career 사이에 자동 동기화 화살표가 없습니다.
- [ ] 거래 발생일/귀속월/실제 지급일을 구분합니다. 원본이 없으면 공란입니다.
- [ ] 급여 총액에 포함된 상여는 별도 기록하더라도 합산하지 않습니다. 연봉 변경은 월 지급 총액이 아닙니다.
- [ ] 원본 경비·서명·완료 PDF·감사 이벤트를 덮어쓰지 않습니다.

## 5. 입사부터 퇴사까지 실제 업무 순서

| 체크 | URL / 역할 / 클릭 순서 | 가상 입력 / 예상 결과 | 실패 시 판단 | 코드·테스트·정책 |
|---|---|---|---|---|
| [ ] | `/admin/employees/new` 관리자 → 등록, `/admin/lifecycle` → 온보딩 | TEST 신입, 실제 확인된 입사일만 등록 | 로그인 권한은 별도 승인, 조직 직책이 앱 권한을 만들지 않음 | [직원 화면](../src/components/employees/screens.tsx), [lifecycle](../tests/lifecycle.test.ts), #35 |
| [ ] | `/organization` 관리자 → 소속/책임자 적용일 | TEST 조직, 확인된 책임자 | 미확정 상하위/책임자는 공란 유지 | [master-review](../tests/master-review.test.ts), #66 |
| [ ] | `/admin/projects` 대표자 → 프로젝트/계약/투입 → Excel | TEST 계약, 미확정 M/M 빈칸 | 자동 0/비례금액 생성 없음 | [commercial](../tests/project-commercial.test.ts), #63 |
| [ ] | `/expenses` 직원 → 저장 → 월 첨부 → 제출 | 합성 PDF 2개 | 제출 후 지급일 창 안에서 수정, 잠금/지급 후 차단 | [Grid](../src/components/expenses/grid.tsx), #26 |
| [ ] | `/leave` 직원 → 신청, 팀장 승인 → 관리자 취소 | 합성 재원 | 원장 차감/정확 복원; 실제 원본 없이 지급하지 않음 | [source tests](../tests/leave-sources.test.ts), #4 |
| [ ] | `/admin/payroll?period=2026-10` 대표자(CEO) → 기록 추가 | TEST-10, 총액 3000000, 근거 TEST 행1, 확정 | 금액 암호화 저장; CEO만 허용, 비CEO 기존 grant도 차단 | [화면](../src/components/payroll/workspace.tsx), [브라우저](../tests/e2e/payroll.spec.ts), #67 |
| [ ] | 같은 화면 → 정정 → 이력 포함 → Export | 총액 3100000, 정정 사유 | 최신값만 합계, 이전 3000000 이력 유지; 빈 지급액은 미확인 | [규칙](../src/lib/payroll/validation.ts), [DB 테스트](../tests/payroll.test.ts), #35 |
| [ ] | `/contracts/me` 직원 서명 → `/admin/contracts` CEO 회사 서명 | TEST 계약 | 본인 Google 신원·버전·시간 증적, 완료 PDF 불변 | [계약](../src/lib/contracts/actions.ts), [테스트](../tests/contracts.test.ts) |
| [ ] | `/admin/offboarding` 관리자 → 확인된 퇴사일, `/admin/certificates` → 퇴직증명서 요청 | TEST 퇴사 직원, TEST 제출처 | INACTIVE와 퇴사일 확인 후 요청/승인, 당시 날짜/PDF 고정 | [퇴직 검증](../tests/retirement-certificate.test.ts), #67 |
| [ ] | 비활성 계정으로 로그인/URL 접근 | 합성 비활성 계정 | 로그인 복구 없이 접근 거부, 과거 기록은 유지 | [권한 테스트](../tests/integrated-scopes.test.ts) |

## 6. 소스 읽기 순서

1. [메뉴/화면 진입](../src/app/[[...path]]/page.tsx)의 `ProtectedPage`: URL을 보고 권한 검증 후 화면을 고릅니다.
2. `src/components/<업무>`: 표시·검색·버튼. [전체 파일 색인](SOURCE_CODE_MAP.md)에서 업무를 찾습니다.
3. `src/app/actions`, `src/app/api`, `src/lib/<업무>/actions.ts`: 저장/다운로드 요청을 검증합니다.
4. `src/lib/<업무>`: 계산·조회·암호화. 예: 급여 `validatePayroll`, `payrollSummary`, `savePayroll`, 증명서 `certificateAction`, `certificatePdf`.
5. [auth/access.ts](../src/lib/auth/access.ts)의 `requireCapability`와 [permissions.ts](../src/lib/permissions.ts)의 `capabilitiesFor`: 서버 신원과 업무 권한을 구분합니다.
6. [migration 설명](SQL_MIGRATION_GUIDE.md): 저장 제약/RLS/RPC/감사. 기존 SQL 원본은 수정하지 않습니다.
7. [tests](../tests), [브라우저](../tests/e2e), [성능](../tests/performance): 가상 입력·예상 결과·금지 결과를 읽습니다.

실제 GitHub 파일: [통합 진입](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/%5B%5B...path%5D%5D/page.tsx), [급여 저장](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/payroll/actions.ts), [급여 DB](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/supabase/migrations/20261201131129_payroll_records.sql). 최종 HEAD의 증거는 PR 본문을 기준으로 합니다.

## 7. 자료·정책 일괄 확인

- [ ] [OWNER_DECISIONS](OWNER_DECISIONS.md)의 질문만 확인했습니다.
- [ ] Git 밖의 `DXT_HR_Migration_Review.xlsx`에서 원본값/후보/사용자 확정값을 구분했습니다.
- [ ] 비공개 검토본의 관리 제외 대상자 제외 및 과거 프로파일 이관 전체 제외, 직원 자가 수정본 보존 지시를 유지했습니다.
- [ ] 원본 파일·개인정보를 PR 첨부나 Git에 넣지 않았습니다.

## 8. 실제 운영 인수

읽기: [STAGING_RUNBOOK](STAGING_RUNBOOK.md) → [STAGING_ACCEPTANCE](STAGING_ACCEPTANCE.md) → [RELEASE_READINESS](RELEASE_READINESS.md).

- [ ] 역할별 실제 Google 세션/타인 UUID/Storage 거부 검증을 승인된 staging에서 별도로 수행했습니다.
- [ ] DB+Storage+Auth 연결+암호화 키의 백업/복구를 확인했습니다.
- [ ] Migration 순서와 운영 원본 매핑, 지급·Import 승인자를 확정했습니다.
- [ ] 코드 PASS만으로 실제 Import/연차 지급/급여 변경/배포하지 않았습니다.

### 대표 함수의 최종 파일 위치

행 번호는 아래 소스 색인의 링크를 기준으로 확인합니다. 주석-only 커밋의 TS/TSX/JS 295개 파일은 컴파일 결과 동등성을 검사했습니다. 기존 migration 39개는 수정하지 않고 신규 2개만 추가했습니다. Python/shell/설정은 주석만 추가했으며 최종 CI에서 실행·구문 호환을 확인합니다.

## Issue #67 추가 정정 — 2026-12-02

근거: [Product Owner 정정](https://github.com/Naeun-Ouh/dxt-hr/issues/67#issuecomment-7331171544). 충돌하는 이전 행별 경비 프로젝트 입력 설명보다 우선합니다.

- [ ] 직원 경비 월을 열어 Set의 프로젝트 관련 체크·검색·선택이 한 번만 나오는지 확인합니다. 체크하고 프로젝트를 선택하지 않으면 저장할 수 없습니다.
- [ ] 공개 프로젝트를 선택하고 행마다 사용일의 투입기간 확인/기간 외/확인 불가가 구분되는지 봅니다. 선택만으로 공식 투입이 되지 않습니다.
- [ ] 271818 입력 즉시 271,818 표시 → 중간 숫자 삭제/수정 → 273,218 붙여넣기 → 저장·새로고침을 확인합니다. 잘못된 문자 입력은 0으로 저장되지 않습니다.
- [ ] Set 체크 해제 후 저장해 Set 연결은 제거되지만 기존 행 프로젝트/LEGACY 이력이 유지되는지 확인합니다.
- [ ] 계약·인별 계약금액·급여·상여·실지급·인사 연봉·경비 필터/회식 배분·경로 기본금액에서도 구분자를 확인합니다. M/M/횟수는 바뀌지 않습니다.
- [ ] 유류/충전 273,218원 원본은 보존되고 청구액은 273,210원, 통행비는 273,218원인지 봅니다. 이 수치는 합성 예시이며 실제 지급하지 않습니다.
- [ ] Excel에서 금액 셀이 숫자이며 합계/정렬 가능한지, 별도 제출 Set 시트와 행별 기존 프로젝트 정보가 분리되는지 봅니다. 원본 정확값 증거 열은 원문 보존 용도입니다.

증거: tests/expense-set-money.test.ts, tests/e2e/expense-set-money.spec.ts 및 기존 경비/급여/계약 브라우저 회귀. 스크린샷 업로드 금지 결정은 유지합니다.

## 최종 PO 화면 리뷰 순서

1. 대표자 → 직원관리 목록의 소속·직책 Select 저장. 조직관리의 상위 조직·책임자·적용일을 확인합니다. 직책은 계정 권한이 아닙니다.
2. 프로젝트 계약 추가 → 1000000 입력 → 1,000,000 표시 → VAT 미확인 저장 거부 → VAT 확인 후 저장합니다. 기존 소수·UNKNOWN은 보존합니다.
3. CEO 급여 → 기본급·Hardship·포함 상여·총액·실지급을 각각 확인합니다. 귀속월 공식 투입 참고는 지급 사유와 구분합니다. 비CEO의 URL/Export는 거부됩니다.
4. 직원 Career → 학력/이전 회사/자격 추가·수정·삭제 → 월 기간 역전 거부 → 태그 추가 → 저장·재조회 → 개인 경력 보관을 확인합니다. 공식 Assignment는 바뀌지 않습니다. Excel만 출력합니다.
5. 예전 검토 Excel의 Profile/Career 후보는 이관 승인 자료로 사용하지 않습니다. 212행 포함 모든 과거 후보를 제외하며 원본·실제 자가작성 데이터는 삭제하지 않습니다.

화면 리뷰 환경은 운영과 분리된 http://localhost:3100 합성 Auth/DB입니다. 진행자가 대표/직원 세션을 준비합니다. Google 로그인·hosted Storage 검증으로 간주하지 않습니다. 서버가 종료되면 접속할 수 없으며 재시작은 기존 Playwright 설정의 로컬 서버와 합성 세션을 사용합니다. 실제 비밀 키를 넣지 않습니다.
