# 기능·검증 매트릭스 — Issue #67

기준: PR #66 `5bdcb7d06999d52b72d141ca05c649237fcbdeaa` / #65 통합 / #35. 기존 전체 CI PASS는 재사용하며 아래 신규 변경은 별도 검증한다. **구현됨은 실제 운영 검증 완료를 뜻하지 않는다.** 전 영역 hosted 역할 UAT와 실제 원본 대사는 운영 승인 전 미실행이다.

| 요구사항 / 화면 | 구현·재사용 범위 / 정책 | DB·권한 | 코드 / 검증 증거 | 상태 |
|---|---|---|---|---|
| 직원·조직·계정 `/admin/employees`, `/organization` | UUID, 재직상태, 책임자/적용일, Google 로그인 | employee/organization/app_memberships; EMPLOYEE_MANAGE, HR Private 별도 | [직원](../src/components/employees/screens.tsx), [검증](../tests/master-review.test.ts), [권한](../tests/employee-roles.test.ts) | 기존 구현; D01 대기 |
| 프로젝트·계약·투입 `/admin/projects`, `/admin/resources` | CEO 계약기간/금액/VAT, 파일 버전, 월 M/M/인원액, Excel | project/assignment/commercial, CEO-only | [화면](../src/components/projects/commercial-workspace.tsx), [보안](../tests/project-document-integrity.test.ts), [통합](../tests/legacy-project-integration.test.ts) | 기존 구현; D02/D03 대기 |
| Career `/career`, `/admin/career` | 개인 기간·학력·전직·자격·태그, 관리자 조회/요청, Excel | career/profile; 본인 수정, 별도 READ/EXPORT/MANAGE | [화면](../src/components/career/workspace.tsx), [테스트](../tests/career-profile.test.ts) | 구현; PPTX 승인 양식 D07 보류 |
| 경비 `/expenses`, `/admin/expenses` | Grid, 다중 월 첨부, Excel, 지급일 잠금, LEGACY Batch/정정 | claim/item/attachment; 본인, EXPENSE_MANAGE, 매핑 CEO | [Grid](../src/components/expenses/grid.tsx), [테스트](../tests/expense-grid.test.ts), [LEGACY](../tests/legacy-expense.test.ts) | 기존 구현; D04 실제 이관 보류 |
| 급여·상여·인상 `/admin/payroll` | 암호화 기록, 귀속월/총액/실지급 분리, 포함 상여 중복 제외, 정정 이력·Excel | payroll_record, PAYROLL_READ + PAYROLL_MANAGE 명시 지정, RLS | [화면](../src/components/payroll/workspace.tsx), [DB/규칙](../tests/payroll.test.ts), [브라우저](../tests/e2e/payroll.spec.ts) | 신규 구현; D06 실운영 보류 |
| 휴가 `/leave`, `/leave/approvals`, `/admin/leave` | 공휴일/반차/연도경계, 승인·복원·재원 유효기간 | ledger/source/account; 본인·직속팀·관리자 경계 | [화면](../src/components/leave/screens.tsx), [교차 검증](../tests/leave-cross-slice.test.ts), [경합 절차](../scripts/leave-races/README.md) | 기존 구현, 실지급 없음 |
| 생일·대휴·이월 `/admin/leave/benefits`, `/admin/leave/carryover` | 기존 승인 근거·중복/경합 방지·검토 원장 | 기존 benefit operation, source, append-only 이력 | [테스트](../tests/leave-benefits.test.ts), [주말근무](../src/components/leave/weekend-screen.tsx) | 기존 구현, D05 대기 |
| 연차 dry-run `/admin/leave/simulation` | #55 기존 계산·출근 근거·비교·Export, 실제 apply 없음 | 기존 직원·원장 조회, LEAVE_MANAGE | [화면](../src/components/leave-simulation/workspace.tsx), [테스트](../tests/leave-simulation.test.ts) | 기존 통합 포함; 자동 부여 미활성 |
| 자산·라이선스·계정 `/assets/me`, `/admin/assets` | 인계 확인·이력, 제품키/비밀번호 암호화 | 기존 asset/vault, 본인/IT 및 reveal 권한 | [화면](../src/components/assets/screens.tsx), [인계 테스트](../tests/asset-transfers.test.ts) | 기존 구현 |
| 계약·인사서류 `/contracts/me`, 직원 인사카드 | 본인 Google 서명→CEO, immutable PDF/직인, HR private docs | 기존 contract/document, 서버 재권한·private Storage | [서명](../tests/contracts.test.ts), [서류](../tests/hr-documents.test.ts) | 기존 구현 |
| 재직·퇴직증명서 `/admin/certificates`, `/certificates/me` | 기존 신청/승인/PDF 재사용, 퇴직 유형·퇴사일 snapshot 추가 | 기존 hr_certificate + 유형, 관리자 퇴직 요청, 비활성 로그인 차단 유지 | [검증](../tests/retirement-certificate.test.ts), [기존](../tests/certificates.test.ts) | 퇴직 신규; D09 미확정 차단 |
| 온·오프보딩·공지·경조사·생일양식 | 기존 checklist/담당자·게시·양식 | operation_case 등 기존 권한, 사직서 CEO-only | [화면](../src/components/operations/screens.tsx), [검증](../tests/operations.test.ts) | 기존 구현; Gmail/cron 보류 유지 |
| 홈/KPI/조회·필터·Export | 기존 compact workspace와 월별/직원별 조회 재사용 | 각 원본 도메인과 같은 범위 | [홈](../src/components/my-page/screen.tsx), [메뉴 검증](../tests/workspaces.test.ts) | 기존 구현; 외부 분석 엔진 없음 |
| 이관/복구 | 원본/Batch/replay/rollback 검토·운영 절차 | 운영 적용/키 복구 승인 분리 | [준비](RELEASE_READINESS.md), [미확정](OWNER_DECISIONS.md) | 코드/절차 있음; 실제 복구·Import 미실행 |

## 문서 우선순위 대사

- 초기 BUSINESS_RULES의 CEO/Admin 투입 편집 및 assignment→Career 자동값 문구는 #63/#64/#66 승인 경계로 대체: 공식 프로젝트·투입은 CEO, Career 독립.
- 초기 ROUTES/UI의 넓은 sidebar는 #29/#51 Design System v2 compact workspace가 현재 기준.
- 연차 추가 기능을 모두 미래로 적은 ROADMAP의 초기 단계 설명은 현재 구현 행과 #35 검수 기록을 우선한다. 법률상 자동 지급/권리 소멸은 구현 완료로 표시하지 않는다.
- #55는 파일/함수 재사용이며 별도 지속 Draft/새 Schema를 만들지 않는다.

## 변경 Migration

기존 마지막 `202612010001_master_review_crud.sql` 이후 `20261201131129_payroll_records.sql` → `20261201131138_retirement_certificates.sql`. 별도 권한 **정의**만 추가하며 실제 계정에 grant를 넣지 않는다. 기존 migration 수정 없음, hosted 적용 없음.

## 검증 결과 (합성 / 운영 구분)

- 기존 #66 CI: 220 unit/DB, 114 browser, 8 performance PASS 재사용.
- 이 작업 로컬 unit/DB: 223 PASS, 소스 주석/SQL 체크섬 추가 검사 1 PASS, Python runner 4 PASS.
- 주석-only 변경: 311파일, 그 중 TS/TSX/JS 295개 컴파일 결과 동일. SQL 원본 39개 보존, 신규 2개.
- 로컬 PostgreSQL 17.11의 독립 2개 연결: 동일 요청 2회 성공·1행, 같은 이전 버전의 동시 정정 1건 성공·1건 STALE_RECORD, 최종 2행. 기존 loopback-only disposable bootstrap과 합성 직원만 사용했고 종료 후 클러스터를 중지함.
- 런타임: 임시 경로의 `@embedded-postgres/darwin-arm64@17.11.0-beta.19` ([배포 출처](https://www.npmjs.com/package/@embedded-postgres/darwin-arm64)). 앱 의존성 변경 없음. Hosted PostgreSQL/Auth/Storage 검증 아님.
- 최종 브라우저/성능/CI 결과와 HEAD는 PR 본문에 별도 기록. 실행하지 않은 운영 전환·실데이터 대사·PPTX는 완료로 표시하지 않음.

로컬 브라우저는 기존 114개 PASS 후 신규 2개 선택자/비활성 로그인 리다이렉트 검증을 수정하여 각각 PASS했다. 성능 회귀 8개 PASS. PostgreSQL 최종 암호문 형식 제약으로 재실행한 동일 경합 결과도 PASS. 신규 퇴직 PDF 제목 및 이후 퇴사일 변경에 대한 승인 snapshot 불변도 검증했다. 최종 한 번의 전체 통합 결과는 GitHub CI를 기준으로 확인한다.

화면 증거(합성)는 Git 밖 비공개 로컬 폴더에 `issue67-payroll.png`, `issue67-retirement.png`로 보존한다. 자동 승인 검토가 불투명한 PNG의 개인정보 포함 여부를 독립적으로 확인할 수 없다는 이유로 GitHub 업로드를 거부하여 Git에서는 제외했다. 생성 코드는 tests/e2e/payroll.spec.ts 및 retirement.spec.ts이며 실제 직원 자료는 사용하지 않는다. 2026-12-02 사용자 지시에 따라 GitHub 게시하지 않으며 최종 로컬 리뷰에만 사용한다.

## 최종 상태 판정 — 2026-12-02

위 **14개 업무 영역**은 승인된 안전한 CRUD/조회·검증 범위에서 구현 및 합성 검증 완료다. 영역 수를 개별 요구사항 개수나 운영 완료율로 환산하지 않는다. 실행 가능한 부분 구현/미구현은 이번 대조에서 발견하지 못했으며 아래 제외·대기를 구현 완료로 계산하지 않는다. #67 본문(댓글 없음), PRODUCT_SPEC, 최신 ROADMAP 승인 보정, 각 행의 코드·테스트 및 남은 TODO를 대조했다. 이번 보완은 문서/주석뿐이며 거래 로직·Schema 변경은 없다.

| 판정 | 대상 / 근거 | 완료 조건 또는 보류 이유 |
|---|---|---|
| 구현 및 검증 완료 | 위 14개 영역의 현재 코드·테스트 링크 | HEAD 8baf496의 전체 CI: unit/DB 224, browser 116, performance 8, Python 4 및 lint/build/typecheck PASS |
| 부분 구현 | 현재 승인 MVP에서 없음 | Career의 PPTX 출력은 별도 승인 보류이며 기존 Career/Excel 미완성으로 혼동하지 않음 |
| 미구현 | 현재 승인 MVP에서 확인된 독립 누락 없음 | 승인되지 않은 지급/세금 자동계산·분석 엔진 등은 기능 누락으로 추가하지 않음 |
| 데이터·정책 결정 대기 | D01~D07, D09; D11은 현행 유지 추천 | 원본/권한/법적 근거 확정 전 미확정 값과 대상만 보류. 기존 CRUD 사용 가능 |
| 실제 환경 검증 대기 | 전 영역 D08 | 실제 Google 로그인, 역할별 RLS/Storage, 백업·키 복구, 실원본 대사. 합성 PASS와 별도 |
| 기존 승인에 따른 보류 | PPTX 양식 출력 D07, 자동 Gmail/cron, 실제 연차 자동 지급·권리 소멸/급여 상계 | 승인 양식/정책/운영 승인 없이는 구현·활성화하지 않음 |
| 기존 Scope OUT | 프로필 사진, PDF Career Export, Skill Matrix/교육/AI/OCR, 손익·원가 배부·가동률·Gantt·복잡한 Dashboard·급여 자동계산 | 확정된 12월 범위 밖. 신규 미완료로 재개발하지 않음 |

기존 단위 PASS를 다시 실행하지 않는다. 최종 주석/문서 보완은 TS/JS 컴파일 결과 동등성 및 문서 경로/SQL 체크섬을 집중 확인한다. 제품 기능 검증 근거: [전체 CI 46750089434](https://github.com/Naeun-Ouh/dxt-hr/actions/runs/46750089434). 최신 문서·주석 HEAD는 PR #68에 기록한다.

최종 주석/문서 후속 검증: 315개 소스는 안내 주석 추가 이외 원문 동일, TS/JS 계열 297개 컴파일 결과 동등, Python AST 동일, Migration 41개 원문 동일, 주석/SQL 체크섬 집중 검사 1건 PASS. 제품 코드 변경이 없어 기존 전체 CI를 재실행하지 않는다.

## Issue #67 추가 정정 — 2026-12-02

근거: [Product Owner 정정](https://github.com/Naeun-Ouh/dxt-hr/issues/67#issuecomment-7331171544). 충돌하는 이전 행별 경비 프로젝트 입력 설명보다 우선합니다.

기존 14영역의 완료 판정은 #68 당시 승인 범위의 기준선이다. 이후 새 PO 결정의 미구현까지 완료로 해석하지 않는다.

| 정정 요구사항 | 구현/검증 대상 | 상태 |
|---|---|---|
| Set 프로젝트 1회/공개 검색/본인 투입 구분 | Grid·save_expense_set·expense_project_options·expense_assignment_status | 후속 구현, 집중 테스트 |
| 금액 공통 입력·조회/쉼표·null 보존 | ui/money-input.tsx·lib/money.ts 및 기존 금액 화면 | 후속 구현, 브라우저 회귀 |
| 숫자 DB·숫자 Excel/원본 보존 | numeric 계약 금액, 경비/급여 숫자 셀, Set 별도 시트 | 후속 구현, 단위/DB 검증 |
| 유류·충전 10원, 통행비 비적용 | 원본 계산값·서버/DB 검증 | 후속 구현, 부정 테스트 |
| 이전 PO 댓글의 기타 후속 변경 | 직원/조직 UI·CEO 급여 전환·Career 양식/과거 이관 후보 제외 | 이번 Set/금액 변경 범위 밖; 별도 후속 미완료 |

실제 데이터 적용/운영 UAT는 계속 대기. 이전 전체 CI 결과를 새 로직의 CI로 대신하지 않으며 후속 PR에 최종 검증 결과를 기록한다.
