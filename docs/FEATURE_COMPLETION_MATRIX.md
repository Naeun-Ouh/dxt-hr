# 기능·검증 매트릭스 — Issue #67

기준: PR #66 `5bdcb7d06999d52b72d141ca05c649237fcbdeaa` / #65 통합 / #35. 기존 전체 CI PASS는 재사용하며 아래 신규 변경은 별도 검증한다. **구현됨은 실제 운영 검증 완료를 뜻하지 않는다.** 전 영역 hosted 역할 UAT와 실제 원본 대사는 운영 승인 전 미실행이다.

| 요구사항 / 화면 | 구현·재사용 범위 / 정책 | DB·권한 | 코드 / 검증 증거 | 상태 |
|---|---|---|---|---|
| 직원·조직·계정 `/admin/employees`, `/organization` | UUID, 재직상태, 책임자/적용일, Google 로그인 | employee/organization/app_memberships; EMPLOYEE_MANAGE, HR Private 별도 | [직원](../src/components/employees/screens.tsx), [검증](../tests/master-review.test.ts), [권한](../tests/employee-roles.test.ts) | 목록 Select 보완; 실제 계정 연결 대기 |
| 프로젝트·계약·투입 `/admin/projects`, `/admin/resources` | CEO 계약기간/금액/VAT, 파일 버전, 월 M/M/인원액, Excel | project/assignment/commercial, CEO-only | [화면](../src/components/projects/commercial-workspace.tsx), [보안](../tests/project-document-integrity.test.ts), [통합](../tests/legacy-project-integration.test.ts) | KRW/VAT 보완; 실제 원본 대사 대기 |
| Career `/career`, `/admin/career` | 개인 기간·학력·전직·자격·태그, 관리자 조회/요청, Excel | career/profile; 본인 수정, 별도 READ/EXPORT/MANAGE | [화면](../src/components/career/workspace.tsx), [테스트](../tests/career-profile.test.ts) | 직접 입력 반복 양식 구현; PPTX 범위 제거 |
| 경비 `/expenses`, `/admin/expenses` | Grid, 다중 월 첨부, Excel, 지급일 잠금, LEGACY Batch/정정 | claim/item/attachment; 본인, EXPENSE_MANAGE, 매핑 CEO | [Grid](../src/components/expenses/grid.tsx), [테스트](../tests/expense-grid.test.ts), [LEGACY](../tests/legacy-expense.test.ts) | 기존 구현; D04 실제 이관 보류 |
| 급여·상여·인상 `/admin/payroll` | 암호화 기록, 귀속월/총액/실지급 분리, 포함 상여 중복 제외, 정정 이력·Excel | payroll_record, 활성 CEO 전용, RLS | [화면](../src/components/payroll/workspace.tsx), [DB/규칙](../tests/payroll.test.ts), [브라우저](../tests/e2e/payroll.spec.ts) | CEO 전용 보완; 실제 원본 반영 보류 |
| 휴가 `/leave`, `/leave/approvals`, `/admin/leave` | 공휴일/반차/연도경계, 승인·복원·재원 유효기간 | ledger/source/account; 본인·직속팀·관리자 경계 | [화면](../src/components/leave/screens.tsx), [교차 검증](../tests/leave-cross-slice.test.ts), [경합 절차](../scripts/leave-races/README.md) | 기존 구현, 실지급 없음 |
| 생일·대휴·이월 `/admin/leave/benefits`, `/admin/leave/carryover` | 기존 승인 근거·중복/경합 방지·검토 원장 | 기존 benefit operation, source, append-only 이력 | [테스트](../tests/leave-benefits.test.ts), [주말근무](../src/components/leave/weekend-screen.tsx) | 기존 구현, D05 대기 |
| 연차 dry-run `/admin/leave/simulation` | #55 기존 계산·출근 근거·비교·Export, 실제 apply 없음 | 기존 직원·원장 조회, LEAVE_MANAGE | [화면](../src/components/leave-simulation/workspace.tsx), [테스트](../tests/leave-simulation.test.ts) | 기존 통합 포함; 자동 부여 미활성 |
| 자산·라이선스·계정 `/assets/me`, `/admin/assets` | 인계 확인·이력, 제품키/비밀번호 암호화 | 기존 asset/vault, 본인/IT 및 reveal 권한 | [화면](../src/components/assets/screens.tsx), [인계 테스트](../tests/asset-transfers.test.ts) | 기존 구현 |
| 계약·인사서류 `/contracts/me`, 직원 인사카드 | 본인 Google 서명→CEO, immutable PDF/직인, HR private docs | 기존 contract/document, 서버 재권한·private Storage | [서명](../tests/contracts.test.ts), [서류](../tests/hr-documents.test.ts) | 기존 구현 |
| 재직·퇴직증명서 `/admin/certificates`, `/certificates/me` | 기존 신청/승인/PDF 재사용, 퇴직 유형·퇴사일 snapshot 추가 | 기존 hr_certificate + 유형, 관리자 퇴직 요청, 비활성 로그인 차단 유지 | [검증](../tests/retirement-certificate.test.ts), [기존](../tests/certificates.test.ts) | 퇴직 신규; D09 미확정 차단 |
| 온·오프보딩·공지·경조사·생일양식 | 기존 checklist/담당자·게시·양식 | operation_case 등 기존 권한, 사직서 CEO-only | [화면](../src/components/operations/screens.tsx), [검증](../tests/operations.test.ts) | 기존 구현; Gmail/cron 보류 유지 |
| 홈/KPI/조회·필터·Export | 기존 compact workspace와 월별/직원별 조회 재사용 | 각 원본 도메인과 같은 범위 | [홈](../src/components/my-page/screen.tsx), [메뉴 검증](../tests/workspaces.test.ts) | 기존 구현; 외부 분석 엔진 없음 |
| 이관/복구 | 원본/Batch/replay/rollback 검토·운영 절차 | 운영 적용/키 복구 승인 분리 | [준비](RELEASE_READINESS.md), [미확정](OWNER_DECISIONS.md) | 코드/절차 있음; 실제 복구·Import 미실행 |

## 최신 PO 잔여 요구사항

| 요구사항 | 코드 근거 | 검증 근거 |
|---|---|---|
| D01 직원 목록 직책·소속, 조직 상하위 | employees/placement.tsx, update_employee_placement, 기존 조직 순환 trigger | owner-policy.test.ts, owner-policy.spec.ts, 기존 master-review |
| D03 신규 KRW 정수·VAT 확인 | commercial-workspace, validateCommercial, save_project_commercial | owner-policy 및 commercial DB/browser |
| D06 CEO 급여·공식 투입 참고 | permissions, has_payroll_capability, payroll screen/actions/export | payroll 단위/DB RLS/RPC 및 브라우저 |
| D07 반복 양식·월 날짜·본인 보관 | career/profile-fields, validation, 기존 career/profile 확장 | owner-policy 및 career browser |
| 과거 Profile 후보 전체 제외 | project-migration/dry-run.ts의 Profiles2024 제외 | project-migration-preview.test.ts |
| PPTX Export 제거 | Career UI·정책/이관/리뷰 문서, PPTX 의존성 없음 | 브라우저 UI 및 Excel 유지 검증 |
| 미확정 투입·금액 정밀도 | assignmentStatus undefined/[] 구분, BigInt 정수 곱셈 | owner-policy 경계값, expense-set-money |

#69 HEAD 156505f380eb62da6c84fea3249cfcccb0391221의 기존 PASS를 재사용한다. 이번 변경의 집중 검증 및 최종 전체 CI 결과·HEAD는 후속 Draft PR에 기록한다. 이전 PASS를 변경된 로직의 PASS로 대신하지 않는다.

신규 테이블 없이 20261202100419_owner_policy_completion.sql을 20261202031854 다음에 추가한다. 실제 환경 적용 없음. payroll 권한 함수 변경, 직원 배치 RPC, 계약 신규값 검사, Career 구조화 배열·월 정밀도·보관을 포함한다.

운영 조건은 OWNER_DECISIONS O01~O07이며 이미 확정한 정책은 재질문하지 않는다. 과거 Profile 212행 포함 전체 후보 및 PPTX 출력은 운영 대기 기능이 아니라 범위에서 제외된 항목이다. 실제 자가작성 Career·Assignment는 유지한다.

전체 영역의 실제 Google/RLS/Storage 역할 UAT, 원본 대사, 백업·키 복구는 별도 운영 검증이다. Import·운영 DB 변경·권한 부여·merge·배포를 수행하지 않는다. Gmail/cron은 계속 비활성이다. 스크린샷은 Git 밖 비공개 로컬에서만 리뷰한다.
