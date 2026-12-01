# 비개발자 소스 지도 — Issue #67

화면 → 요청 → 규칙/조회 → 권한 → DB → 테스트 순서로 읽습니다. 코드의 한국어 주석은 권한을 부여하는 문서가 아닙니다.

- 진입: [통합 화면](../src/app/[[...path]]/page.tsx), [메뉴](../src/lib/workspaces.ts), [권한](../src/lib/permissions.ts).
- 신규 급여: [화면](../src/components/payroll/workspace.tsx) → [저장](../src/lib/payroll/actions.ts) → [규칙](../src/lib/payroll/validation.ts) → [DB](../supabase/migrations/20261201131129_payroll_records.sql) → [검증](../tests/payroll.test.ts).
- 증명서: [화면](../src/components/certificates/workspace.tsx) → [요청](../src/lib/certificates/actions.ts) → [PDF](../src/lib/certificates/pdf.ts) → [검증](../tests/retirement-certificate.test.ts).
- 함수는 파일의 한국어 설명에서 이름으로 찾을 수 있습니다. 행 번호는 주석 추가로 변하므로 PR의 최종 파일 링크를 기준으로 확인합니다.
- 기존 SQL 원본/체크섬과 대상은 [SQL 설명](SQL_MIGRATION_GUIDE.md)에 전수 대응합니다. JSON/lockfile/자동생성/바이너리는 형식과 무결성 보존을 위해 주석을 삽입하지 않습니다.

| 직접 관리 파일 / 예외 | 업무 역할 | 처리 |
|---|---|---|
| [.env.example](../.env.example) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [.github/workflows/ci.yml](../.github/workflows/ci.yml) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [.gitignore](../.gitignore) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [docs/evidence/issue58/postgres-benefits-run1.json](../docs/evidence/issue58/postgres-benefits-run1.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/evidence/issue58/postgres-benefits-run2.json](../docs/evidence/issue58/postgres-benefits-run2.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/evidence/issue58/postgres-main.json](../docs/evidence/issue58/postgres-main.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-admin.png](../docs/screenshots/contracts-admin.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-ceo-seal.png](../docs/screenshots/contracts-ceo-seal.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-ceo.png](../docs/screenshots/contracts-ceo.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-completed.png](../docs/screenshots/contracts-completed.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-employee.png](../docs/screenshots/contracts-employee.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-my-list.png](../docs/screenshots/contracts-my-list.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-pdf.png](../docs/screenshots/contracts-pdf.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-seal-management.png](../docs/screenshots/contracts-seal-management.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/contracts-sealed-pdf.png](../docs/screenshots/contracts-sealed-pdf.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/frame-01-shell.png](../docs/screenshots/frame-01-shell.png) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue19-admin-history.png](../docs/screenshots/issue19-admin-history.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue19-admin-pending.png](../docs/screenshots/issue19-admin-pending.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue19-history.png](../docs/screenshots/issue19-history.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue19-incoming.png](../docs/screenshots/issue19-incoming.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue19-mobile.png](../docs/screenshots/issue19-mobile.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue19-outgoing.png](../docs/screenshots/issue19-outgoing.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue23-admin-grid.png](../docs/screenshots/issue23-admin-grid.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue23-employee-grid.png](../docs/screenshots/issue23-employee-grid.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue23-import-grid.png](../docs/screenshots/issue23-import-grid.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue23-submitted-grid.png](../docs/screenshots/issue23-submitted-grid.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue23-vehicle-detail.png](../docs/screenshots/issue23-vehicle-detail.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue26-amount-editing.png](../docs/screenshots/issue26-amount-editing.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue26-compact-filters.png](../docs/screenshots/issue26-compact-filters.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue26-date-picker.png](../docs/screenshots/issue26-date-picker.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue26-monthly-attachments.png](../docs/screenshots/issue26-monthly-attachments.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue28-card-management.png](../docs/screenshots/issue28-card-management.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue28-card-register.png](../docs/screenshots/issue28-card-register.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue28-grid.png](../docs/screenshots/issue28-grid.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue28-import-preview.png](../docs/screenshots/issue28-import-preview.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue28-validation.png](../docs/screenshots/issue28-validation.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-asset-1440.png](../docs/screenshots/issue29/after-asset-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-asset-390.png](../docs/screenshots/issue29/after-asset-390.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-asset-768.png](../docs/screenshots/issue29/after-asset-768.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-contract-1440.png](../docs/screenshots/issue29/after-contract-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-contract-390.png](../docs/screenshots/issue29/after-contract-390.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-contract-768.png](../docs/screenshots/issue29/after-contract-768.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-employee-1440.png](../docs/screenshots/issue29/after-employee-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-employee-390.png](../docs/screenshots/issue29/after-employee-390.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-employee-768.png](../docs/screenshots/issue29/after-employee-768.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-expense-1440.png](../docs/screenshots/issue29/after-expense-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-expense-390.png](../docs/screenshots/issue29/after-expense-390.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-expense-768.png](../docs/screenshots/issue29/after-expense-768.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-expense-drawer.png](../docs/screenshots/issue29/after-expense-drawer.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-import-modal.png](../docs/screenshots/issue29/after-import-modal.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-leave-1440.png](../docs/screenshots/issue29/after-leave-1440.png) | 휴가 신청·승인·원장·근무일 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-leave-390.png](../docs/screenshots/issue29/after-leave-390.png) | 휴가 신청·승인·원장·근무일 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-leave-768.png](../docs/screenshots/issue29/after-leave-768.png) | 휴가 신청·승인·원장·근무일 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-project-1440.png](../docs/screenshots/issue29/after-project-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-project-390.png](../docs/screenshots/issue29/after-project-390.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/after-project-768.png](../docs/screenshots/issue29/after-project-768.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/before-asset-1440.png](../docs/screenshots/issue29/before-asset-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/before-contract-1440.png](../docs/screenshots/issue29/before-contract-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/before-employee-1440.png](../docs/screenshots/issue29/before-employee-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/before-expense-1440.png](../docs/screenshots/issue29/before-expense-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/before-leave-1440.png](../docs/screenshots/issue29/before-leave-1440.png) | 휴가 신청·승인·원장·근무일 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue29/before-project-1440.png](../docs/screenshots/issue29/before-project-1440.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue32-admin-review.png](../docs/screenshots/issue32-admin-review.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue32-certificate-pdf.png](../docs/screenshots/issue32-certificate-pdf.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue32-employee-requests.png](../docs/screenshots/issue32-employee-requests.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue32-issued.png](../docs/screenshots/issue32-issued.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue33-document-history.png](../docs/screenshots/issue33-document-history.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue33-document-upload.png](../docs/screenshots/issue33-document-upload.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue33-self-documents.png](../docs/screenshots/issue33-self-documents.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue35-lifecycle-detail.png](../docs/screenshots/issue35-lifecycle-detail.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue35-lifecycle-queue.png](../docs/screenshots/issue35-lifecycle-queue.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue35-migration-review.png](../docs/screenshots/issue35-migration-review.png) | 원본 보존과 데이터 이관 후보 검토 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue4-carryover-admin.png](../docs/screenshots/issue4-carryover-admin.png) | 공식 투입 근거에 따른 이월 대상 검토 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue4-carryover-evidence.png](../docs/screenshots/issue4-carryover-evidence.png) | 공식 투입 근거에 따른 이월 대상 검토 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue4-carryover-own.png](../docs/screenshots/issue4-carryover-own.png) | 공식 투입 근거에 따른 이월 대상 검토 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue45-my-page-mobile.png](../docs/screenshots/issue45-my-page-mobile.png) | 로그인한 직원의 업무 현황 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue45-my-page.png](../docs/screenshots/issue45-my-page.png) | 로그인한 직원의 업무 현황 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue45-own-assets.png](../docs/screenshots/issue45-own-assets.png) | 장비 보유·인계와 비밀 계정 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue46-fuel-grid.png](../docs/screenshots/issue46-fuel-grid.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue46-route-manager.png](../docs/screenshots/issue46-route-manager.png) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue47-contract-overdue.png](../docs/screenshots/issue47-contract-overdue.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue47-contract-register.png](../docs/screenshots/issue47-contract-register.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue51-admin.png](../docs/screenshots/issue51-admin.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue51-home.png](../docs/screenshots/issue51-home.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue51-mobile.png](../docs/screenshots/issue51-mobile.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue63-career-admin.png](../docs/screenshots/issue63-career-admin.png) | 직원이 작성하는 개인 경력과 프로필 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue63-career-own.png](../docs/screenshots/issue63-career-own.png) | 직원이 작성하는 개인 경력과 프로필 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue63-project-commercial.png](../docs/screenshots/issue63-project-commercial.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/issue63-project-summary.png](../docs/screenshots/issue63-project-summary.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/leave-benefit-preview.png](../docs/screenshots/leave-benefit-preview.png) | 휴가 신청·승인·원장·근무일 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/leave-experience-request.png](../docs/screenshots/leave-experience-request.png) | 휴가 신청·승인·원장·근무일 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/leave-simulation-2027.png](../docs/screenshots/leave-simulation-2027.png) | 휴가 신청·승인·원장·근무일 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/leave-simulation-evidence.png](../docs/screenshots/leave-simulation-evidence.png) | 휴가 신청·승인·원장·근무일 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/legacy-expense-admin.png](../docs/screenshots/legacy-expense-admin.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/legacy-expense-own.png](../docs/screenshots/legacy-expense-own.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/login.png](../docs/screenshots/login.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/master-review-commercial.png](../docs/screenshots/master-review-commercial.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/master-review-legacy.png](../docs/screenshots/master-review-legacy.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/master-review-organization.png](../docs/screenshots/master-review-organization.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/mobile-shell.png](../docs/screenshots/mobile-shell.png) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase2-directory.png](../docs/screenshots/phase2-directory.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase2-employee-detail.png](../docs/screenshots/phase2-employee-detail.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase2-employee-new.png](../docs/screenshots/phase2-employee-new.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase2-mobile-directory.png](../docs/screenshots/phase2-mobile-directory.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase2-organization.png](../docs/screenshots/phase2-organization.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase2-private-masked.png](../docs/screenshots/phase2-private-masked.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase3-career-mobile.png](../docs/screenshots/phase3-career-mobile.png) | 직원이 작성하는 개인 경력과 프로필 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase3-career.png](../docs/screenshots/phase3-career.png) | 직원이 작성하는 개인 경력과 프로필 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase3-my-projects.png](../docs/screenshots/phase3-my-projects.png) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase3-project-detail.png](../docs/screenshots/phase3-project-detail.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase3-project-list.png](../docs/screenshots/phase3-project-list.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase3-resources.png](../docs/screenshots/phase3-resources.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase3-team-career.png](../docs/screenshots/phase3-team-career.png) | 직원이 작성하는 개인 경력과 프로필 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4a-admin.png](../docs/screenshots/phase4a-admin.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4a-approvals.png](../docs/screenshots/phase4a-approvals.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4a-calendar.png](../docs/screenshots/phase4a-calendar.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4a-detail.png](../docs/screenshots/phase4a-detail.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4a-mobile.png](../docs/screenshots/phase4a-mobile.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4a-overview.png](../docs/screenshots/phase4a-overview.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4a-past-date.png](../docs/screenshots/phase4a-past-date.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4a-request.png](../docs/screenshots/phase4a-request.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4b-birthday-request.png](../docs/screenshots/phase4b-birthday-request.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4b-holiday-request.png](../docs/screenshots/phase4b-holiday-request.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4b-holidays.png](../docs/screenshots/phase4b-holidays.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4b-source-overview.png](../docs/screenshots/phase4b-source-overview.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase4b-sources-admin.png](../docs/screenshots/phase4b-sources-admin.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase5-admin.png](../docs/screenshots/phase5-admin.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase5-dining.png](../docs/screenshots/phase5-dining.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase5-entry-mobile.png](../docs/screenshots/phase5-entry-mobile.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase5-entry.png](../docs/screenshots/phase5-entry.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase5-my-expenses.png](../docs/screenshots/phase5-my-expenses.png) | 직원별 월 경비·증빙·지급 잠금 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase5-validation.png](../docs/screenshots/phase5-validation.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase5-vehicle.png](../docs/screenshots/phase5-vehicle.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase6-accounts.png](../docs/screenshots/phase6-accounts.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase6-asset-history.png](../docs/screenshots/phase6-asset-history.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase6-assets.png](../docs/screenshots/phase6-assets.png) | 장비 보유·인계와 비밀 계정 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase6-my-assets-mobile.png](../docs/screenshots/phase6-my-assets-mobile.png) | 장비 보유·인계와 비밀 계정 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase6-my-assets.png](../docs/screenshots/phase6-my-assets.png) | 장비 보유·인계와 비밀 계정 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase6-windows.png](../docs/screenshots/phase6-windows.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase7-announcements.png](../docs/screenshots/phase7-announcements.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase7-birthday.png](../docs/screenshots/phase7-birthday.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase7-family-board.png](../docs/screenshots/phase7-family-board.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase7-family-mobile.png](../docs/screenshots/phase7-family-mobile.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase7-family-registration.png](../docs/screenshots/phase7-family-registration.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase7-offboarding.png](../docs/screenshots/phase7-offboarding.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/phase7-onboarding.png](../docs/screenshots/phase7-onboarding.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/sidebar-combined.png](../docs/screenshots/sidebar-combined.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/sidebar-division.png](../docs/screenshots/sidebar-division.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/sidebar-employee.png](../docs/screenshots/sidebar-employee.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/sidebar-expense.png](../docs/screenshots/sidebar-expense.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/sidebar-it.png](../docs/screenshots/sidebar-it.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/sidebar-leader.png](../docs/screenshots/sidebar-leader.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-assets.png](../docs/screenshots/ui-system/after-assets.png) | 장비 보유·인계와 비밀 계정 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-contract-signing.png](../docs/screenshots/ui-system/after-contract-signing.png) | DXT Design System v2 공통 화면 표현 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-contracts.png](../docs/screenshots/ui-system/after-contracts.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-employee-form.png](../docs/screenshots/ui-system/after-employee-form.png) | DXT Design System v2 공통 화면 표현 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-employees.png](../docs/screenshots/ui-system/after-employees.png) | 직원 기본정보와 별도 보호되는 인사정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-expenses.png](../docs/screenshots/ui-system/after-expenses.png) | 직원별 월 경비·증빙·지급 잠금 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-mobile-form.png](../docs/screenshots/ui-system/after-mobile-form.png) | DXT Design System v2 공통 화면 표현 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-private.png](../docs/screenshots/ui-system/after-private.png) | DXT Design System v2 공통 화면 표현 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-projects.png](../docs/screenshots/ui-system/after-projects.png) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/after-seals.png](../docs/screenshots/ui-system/after-seals.png) | DXT Design System v2 공통 화면 표현 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/before-assets.png](../docs/screenshots/ui-system/before-assets.png) | 장비 보유·인계와 비밀 계정 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/before-contracts.png](../docs/screenshots/ui-system/before-contracts.png) | 근로계약·본인 서명·회사 직인 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/before-employee-form.png](../docs/screenshots/ui-system/before-employee-form.png) | DXT Design System v2 공통 화면 표현 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/before-employees.png](../docs/screenshots/ui-system/before-employees.png) | 직원 기본정보와 별도 보호되는 인사정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/before-expenses.png](../docs/screenshots/ui-system/before-expenses.png) | 직원별 월 경비·증빙·지급 잠금 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/before-projects.png](../docs/screenshots/ui-system/before-projects.png) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/ui-system/before-seals.png](../docs/screenshots/ui-system/before-seals.png) | DXT Design System v2 공통 화면 표현 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/weekend-own.png](../docs/screenshots/weekend-own.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [docs/screenshots/weekend-review.png](../docs/screenshots/weekend-review.png) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [eslint.config.mjs](../eslint.config.mjs) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [next-env.d.ts](../next-env.d.ts) | 애플리케이션 실행과 통합 검증 | 자동생성/외부 관리 — 수정 제외 |
| [next.config.ts](../next.config.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [package-lock.json](../package-lock.json) | 애플리케이션 실행과 통합 검증 | 자동생성/외부 관리 — 수정 제외 |
| [package.json](../package.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [playwright.config.ts](../playwright.config.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [public/figma/Avatar.svg](../public/figma/Avatar.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/Calendar.svg](../public/figma/Calendar.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/CalendarCheck.svg](../public/figma/CalendarCheck.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/CalendarCog.svg](../public/figma/CalendarCog.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/ChartNetwork.svg](../public/figma/ChartNetwork.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/ChevronLeftP2.svg](../public/figma/ChevronLeftP2.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/ChevronRight.svg](../public/figma/ChevronRight.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/ChevronRight1P2.svg](../public/figma/ChevronRight1P2.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/CircleX.svg](../public/figma/CircleX.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/CreditCard.svg](../public/figma/CreditCard.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/FileSpreadsheet.svg](../public/figma/FileSpreadsheet.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/FolderCog.svg](../public/figma/FolderCog.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/FolderLock.svg](../public/figma/FolderLock.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/Heart.svg](../public/figma/Heart.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/KeyRound.svg](../public/figma/KeyRound.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/Laptop.svg](../public/figma/Laptop.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/LeaveClock.svg](../public/figma/LeaveClock.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/LeaveClose.svg](../public/figma/LeaveClose.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/LockKeyholeP2.svg](../public/figma/LockKeyholeP2.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/Megaphone.svg](../public/figma/Megaphone.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/ReceiptText.svg](../public/figma/ReceiptText.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/SearchP2.svg](../public/figma/SearchP2.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/Settings.svg](../public/figma/Settings.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/ShieldCheck.svg](../public/figma/ShieldCheck.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/UserAvatar.svg](../public/figma/UserAvatar.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/UserCog.svg](../public/figma/UserCog.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/UserMinus.svg](../public/figma/UserMinus.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/UserPlus.svg](../public/figma/UserPlus.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/Users2.svg](../public/figma/Users2.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [public/figma/Users3.svg](../public/figma/Users3.svg) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [scripts/backfill-birthday-calendar.ts](../scripts/backfill-birthday-calendar.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [scripts/document-source.mjs](../scripts/document-source.mjs) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [scripts/expense-migration.ts](../scripts/expense-migration.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [scripts/leave-races/bootstrap.sql](../scripts/leave-races/bootstrap.sql) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [scripts/leave-races/disposable.sh](../scripts/leave-races/disposable.sh) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [scripts/leave-races/run.py](../scripts/leave-races/run.py) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [scripts/leave-races/test_runner.py](../scripts/leave-races/test_runner.py) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [scripts/legacy-dry-run.ts](../scripts/legacy-dry-run.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [scripts/preflight-leave-sources.sql](../scripts/preflight-leave-sources.sql) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [scripts/project-migration-preview.ts](../scripts/project-migration-preview.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [scripts/project-review/bootstrap.sql](../scripts/project-review/bootstrap.sql) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [scripts/project-review/disposable.sh](../scripts/project-review/disposable.sh) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [scripts/project-review/security.sql](../scripts/project-review/security.sql) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [scripts/release-metadata-preflight.sql](../scripts/release-metadata-preflight.sql) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/[[...path]]/page.tsx](../src/app/[[...path]]/page.tsx) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/actions/assets.ts](../src/app/actions/assets.ts) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [src/app/actions/career.ts](../src/app/actions/career.ts) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [src/app/actions/employees.ts](../src/app/actions/employees.ts) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [src/app/actions/expenses.ts](../src/app/actions/expenses.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/app/actions/holidays.ts](../src/app/actions/holidays.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/actions/hr-documents.ts](../src/app/actions/hr-documents.ts) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [src/app/actions/leave.ts](../src/app/actions/leave.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/app/actions/legacy-project.ts](../src/app/actions/legacy-project.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/actions/operations.ts](../src/app/actions/operations.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/app/actions/project-commercial.ts](../src/app/actions/project-commercial.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/actions/projects.ts](../src/app/actions/projects.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/app/actions/weekend-work.ts](../src/app/actions/weekend-work.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/api/career/export/route.ts](../src/app/api/career/export/route.ts) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [src/app/api/certificates/[id]/pdf/route.ts](../src/app/api/certificates/[id]/pdf/route.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/app/api/contracts/[id]/pdf/route.ts](../src/app/api/contracts/[id]/pdf/route.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/app/api/contracts/seals/[id]/route.ts](../src/app/api/contracts/seals/[id]/route.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/app/api/cron/company-mail/route.ts](../src/app/api/cron/company-mail/route.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [src/app/api/expenses/export/route.ts](../src/app/api/expenses/export/route.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/app/api/expenses/receipts/[id]/route.ts](../src/app/api/expenses/receipts/[id]/route.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/app/api/expenses/template/route.ts](../src/app/api/expenses/template/route.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/app/api/hr-documents/[id]/route.ts](../src/app/api/hr-documents/[id]/route.ts) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [src/app/api/leave-simulation/route.ts](../src/app/api/leave-simulation/route.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/app/api/migration-review/route.ts](../src/app/api/migration-review/route.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [src/app/api/offboarding/documents/[id]/route.ts](../src/app/api/offboarding/documents/[id]/route.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [src/app/api/payroll/export/route.ts](../src/app/api/payroll/export/route.ts) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [src/app/api/projects/[id]/excel/route.ts](../src/app/api/projects/[id]/excel/route.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/app/api/projects/documents/[id]/route.ts](../src/app/api/projects/documents/[id]/route.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/app/auth/callback/route.ts](../src/app/auth/callback/route.ts) | 로그인 신원과 업무 접근권한 | 한국어 업무 주석 적용 |
| [src/app/design-system.css](../src/app/design-system.css) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/error.tsx](../src/app/error.tsx) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/globals.css](../src/app/globals.css) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/layout.tsx](../src/app/layout.tsx) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/login/actions.ts](../src/app/login/actions.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/login/page.tsx](../src/app/login/page.tsx) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/app/not-found.tsx](../src/app/not-found.tsx) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/components/app-shell.tsx](../src/components/app-shell.tsx) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [src/components/assets/employee-panel.tsx](../src/components/assets/employee-panel.tsx) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [src/components/assets/forms.tsx](../src/components/assets/forms.tsx) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [src/components/assets/my-assets.tsx](../src/components/assets/my-assets.tsx) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [src/components/assets/screens.tsx](../src/components/assets/screens.tsx) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [src/components/brand.tsx](../src/components/brand.tsx) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [src/components/career/screens.tsx](../src/components/career/screens.tsx) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [src/components/career/workspace.tsx](../src/components/career/workspace.tsx) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [src/components/carryover/screen.tsx](../src/components/carryover/screen.tsx) | 공식 투입 근거에 따른 이월 대상 검토 | 한국어 업무 주석 적용 |
| [src/components/carryover/workspace.tsx](../src/components/carryover/workspace.tsx) | 공식 투입 근거에 따른 이월 대상 검토 | 한국어 업무 주석 적용 |
| [src/components/certificates/screen.tsx](../src/components/certificates/screen.tsx) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/components/certificates/workspace.tsx](../src/components/certificates/workspace.tsx) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/components/contracts/forms.tsx](../src/components/contracts/forms.tsx) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/components/contracts/register.tsx](../src/components/contracts/register.tsx) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/components/contracts/screens.tsx](../src/components/contracts/screens.tsx) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/components/contracts/seal-form.tsx](../src/components/contracts/seal-form.tsx) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/components/contracts/seal-screen.tsx](../src/components/contracts/seal-screen.tsx) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/components/employees/forms.tsx](../src/components/employees/forms.tsx) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [src/components/employees/screens.tsx](../src/components/employees/screens.tsx) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [src/components/expenses/card-manager.tsx](../src/components/expenses/card-manager.tsx) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/forms.tsx](../src/components/expenses/forms.tsx) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/grid.tsx](../src/components/expenses/grid.tsx) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/import-dialog.tsx](../src/components/expenses/import-dialog.tsx) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/legacy-project-mapping.tsx](../src/components/expenses/legacy-project-mapping.tsx) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/legacy-review.module.css](../src/components/expenses/legacy-review.module.css) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/legacy-review.tsx](../src/components/expenses/legacy-review.tsx) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/route-manager.tsx](../src/components/expenses/route-manager.tsx) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/routes.module.css](../src/components/expenses/routes.module.css) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/expenses/screens.tsx](../src/components/expenses/screens.tsx) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/components/hr-documents/panel.tsx](../src/components/hr-documents/panel.tsx) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [src/components/leave-benefits/screen.tsx](../src/components/leave-benefits/screen.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave-benefits/workspace.tsx](../src/components/leave-benefits/workspace.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave-simulation/screen.tsx](../src/components/leave-simulation/screen.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave-simulation/workspace.module.css](../src/components/leave-simulation/workspace.module.css) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave-simulation/workspace.tsx](../src/components/leave-simulation/workspace.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave/forms.tsx](../src/components/leave/forms.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave/holidays.tsx](../src/components/leave/holidays.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave/promotion-guide.tsx](../src/components/leave/promotion-guide.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave/screens.tsx](../src/components/leave/screens.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave/weekend-forms.tsx](../src/components/leave/weekend-forms.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/leave/weekend-screen.tsx](../src/components/leave/weekend-screen.tsx) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/components/migration/screen.tsx](../src/components/migration/screen.tsx) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [src/components/migration/workspace.module.css](../src/components/migration/workspace.module.css) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [src/components/migration/workspace.tsx](../src/components/migration/workspace.tsx) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [src/components/my-page/screen.tsx](../src/components/my-page/screen.tsx) | 로그인한 직원의 업무 현황 | 한국어 업무 주석 적용 |
| [src/components/operations/forms.tsx](../src/components/operations/forms.tsx) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/components/operations/lifecycle-screen.tsx](../src/components/operations/lifecycle-screen.tsx) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/components/operations/lifecycle-workspace.tsx](../src/components/operations/lifecycle-workspace.tsx) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/components/operations/screens.tsx](../src/components/operations/screens.tsx) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/components/payroll/screen.tsx](../src/components/payroll/screen.tsx) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [src/components/payroll/workspace.tsx](../src/components/payroll/workspace.tsx) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [src/components/projects/commercial-workspace.tsx](../src/components/projects/commercial-workspace.tsx) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/components/projects/employee-tab.tsx](../src/components/projects/employee-tab.tsx) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/components/projects/forms.tsx](../src/components/projects/forms.tsx) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/components/projects/screens.tsx](../src/components/projects/screens.tsx) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/components/ui/navigation-panel.tsx](../src/components/ui/navigation-panel.tsx) | DXT Design System v2 공통 화면 표현 | 한국어 업무 주석 적용 |
| [src/components/ui/primitives.tsx](../src/components/ui/primitives.tsx) | DXT Design System v2 공통 화면 표현 | 한국어 업무 주석 적용 |
| [src/components/ui/workspace.tsx](../src/components/ui/workspace.tsx) | DXT Design System v2 공통 화면 표현 | 한국어 업무 주석 적용 |
| [src/components/workspace-navigation.tsx](../src/components/workspace-navigation.tsx) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [src/lib/assets/data.ts](../src/lib/assets/data.ts) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [src/lib/assets/types.ts](../src/lib/assets/types.ts) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [src/lib/assets/validation.ts](../src/lib/assets/validation.ts) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [src/lib/auth/access.ts](../src/lib/auth/access.ts) | 로그인 신원과 업무 접근권한 | 한국어 업무 주석 적용 |
| [src/lib/auth/config.ts](../src/lib/auth/config.ts) | 로그인 신원과 업무 접근권한 | 한국어 업무 주석 적용 |
| [src/lib/auth/server.ts](../src/lib/auth/server.ts) | 로그인 신원과 업무 접근권한 | 한국어 업무 주석 적용 |
| [src/lib/career/data.ts](../src/lib/career/data.ts) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [src/lib/career/export.ts](../src/lib/career/export.ts) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [src/lib/career/types.ts](../src/lib/career/types.ts) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [src/lib/carryover/actions.ts](../src/lib/carryover/actions.ts) | 공식 투입 근거에 따른 이월 대상 검토 | 한국어 업무 주석 적용 |
| [src/lib/carryover/data.ts](../src/lib/carryover/data.ts) | 공식 투입 근거에 따른 이월 대상 검토 | 한국어 업무 주석 적용 |
| [src/lib/carryover/types.ts](../src/lib/carryover/types.ts) | 공식 투입 근거에 따른 이월 대상 검토 | 한국어 업무 주석 적용 |
| [src/lib/certificates/actions.ts](../src/lib/certificates/actions.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/lib/certificates/data.ts](../src/lib/certificates/data.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/lib/certificates/limits.ts](../src/lib/certificates/limits.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/lib/certificates/pdf.ts](../src/lib/certificates/pdf.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/lib/certificates/storage.ts](../src/lib/certificates/storage.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/lib/certificates/types.ts](../src/lib/certificates/types.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [src/lib/contracts/actions.ts](../src/lib/contracts/actions.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/data.ts](../src/lib/contracts/data.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/pdf.ts](../src/lib/contracts/pdf.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/reason.ts](../src/lib/contracts/reason.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/register.ts](../src/lib/contracts/register.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/seal-actions.ts](../src/lib/contracts/seal-actions.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/seal-image.ts](../src/lib/contracts/seal-image.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/seals.ts](../src/lib/contracts/seals.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/storage.ts](../src/lib/contracts/storage.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/contracts/types.ts](../src/lib/contracts/types.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [src/lib/employees/crypto-server.ts](../src/lib/employees/crypto-server.ts) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [src/lib/employees/data.ts](../src/lib/employees/data.ts) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [src/lib/employees/encryption.ts](../src/lib/employees/encryption.ts) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [src/lib/employees/types.ts](../src/lib/employees/types.ts) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [src/lib/employees/validation.ts](../src/lib/employees/validation.ts) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [src/lib/expenses/batch-pages.ts](../src/lib/expenses/batch-pages.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/expenses/cards.ts](../src/lib/expenses/cards.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/expenses/data.ts](../src/lib/expenses/data.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/expenses/grid.ts](../src/lib/expenses/grid.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/expenses/routes.ts](../src/lib/expenses/routes.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/expenses/transport.ts](../src/lib/expenses/transport.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/expenses/types.ts](../src/lib/expenses/types.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/expenses/validation.ts](../src/lib/expenses/validation.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/expenses/workbook.ts](../src/lib/expenses/workbook.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [src/lib/hr-documents/data.ts](../src/lib/hr-documents/data.ts) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [src/lib/hr-documents/storage.ts](../src/lib/hr-documents/storage.ts) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [src/lib/hr-documents/types.ts](../src/lib/hr-documents/types.ts) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [src/lib/hr-documents/validation.ts](../src/lib/hr-documents/validation.ts) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [src/lib/leave-benefits/actions.ts](../src/lib/leave-benefits/actions.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave-benefits/data.ts](../src/lib/leave-benefits/data.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave-benefits/types.ts](../src/lib/leave-benefits/types.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave-simulation/data.ts](../src/lib/leave-simulation/data.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave-simulation/engine.ts](../src/lib/leave-simulation/engine.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave-simulation/export.ts](../src/lib/leave-simulation/export.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave-simulation/input.ts](../src/lib/leave-simulation/input.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave/data.ts](../src/lib/leave/data.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave/experience.ts](../src/lib/leave/experience.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave/holidays.ts](../src/lib/leave/holidays.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave/types.ts](../src/lib/leave/types.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave/validation.ts](../src/lib/leave/validation.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave/weekend-data.ts](../src/lib/leave/weekend-data.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/leave/weekend.ts](../src/lib/leave/weekend.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [src/lib/migration/dry-run.ts](../src/lib/migration/dry-run.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [src/lib/migration/expense-source.ts](../src/lib/migration/expense-source.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [src/lib/migration/review.ts](../src/lib/migration/review.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [src/lib/my-page/data.ts](../src/lib/my-page/data.ts) | 로그인한 직원의 업무 현황 | 한국어 업무 주석 적용 |
| [src/lib/operations/data.ts](../src/lib/operations/data.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/operations/lifecycle-data.ts](../src/lib/operations/lifecycle-data.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/operations/lifecycle.ts](../src/lib/operations/lifecycle.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/operations/mail-server.ts](../src/lib/operations/mail-server.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/operations/mail.ts](../src/lib/operations/mail.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/operations/owner-pages.ts](../src/lib/operations/owner-pages.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/operations/service.ts](../src/lib/operations/service.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/operations/types.ts](../src/lib/operations/types.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/operations/validation.ts](../src/lib/operations/validation.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [src/lib/payroll/actions.ts](../src/lib/payroll/actions.ts) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [src/lib/payroll/data.ts](../src/lib/payroll/data.ts) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [src/lib/payroll/types.ts](../src/lib/payroll/types.ts) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [src/lib/payroll/validation.ts](../src/lib/payroll/validation.ts) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [src/lib/permissions.ts](../src/lib/permissions.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [src/lib/project-migration/dry-run.ts](../src/lib/project-migration/dry-run.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [src/lib/projects/access.ts](../src/lib/projects/access.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/projects/commercial-data.ts](../src/lib/projects/commercial-data.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/projects/commercial-excel.ts](../src/lib/projects/commercial-excel.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/projects/commercial-storage.ts](../src/lib/projects/commercial-storage.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/projects/commercial.ts](../src/lib/projects/commercial.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/projects/coverage.ts](../src/lib/projects/coverage.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/projects/data.ts](../src/lib/projects/data.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/projects/types.ts](../src/lib/projects/types.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/projects/validation.ts](../src/lib/projects/validation.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [src/lib/routes.ts](../src/lib/routes.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [src/lib/workspaces.ts](../src/lib/workspaces.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [src/proxy.ts](../src/proxy.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [supabase/migrations/202609300001_foundation.sql](../supabase/migrations/202609300001_foundation.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202609300002_employees.sql](../supabase/migrations/202609300002_employees.sql) | 직원 기본정보와 별도 보호되는 인사정보 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202609300003_employee_roles.sql](../supabase/migrations/202609300003_employee_roles.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202609300004_projects.sql](../supabase/migrations/202609300004_projects.sql) | 대표자 전용 공식 프로젝트·계약·투입 정보 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202609300005_team_career_read.sql](../supabase/migrations/202609300005_team_career_read.sql) | 직원이 작성하는 개인 경력과 프로필 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202610010006_expenses.sql](../supabase/migrations/202610010006_expenses.sql) | 직원별 월 경비·증빙·지급 잠금 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202610010007_assets.sql](../supabase/migrations/202610010007_assets.sql) | 장비 보유·인계와 비밀 계정 정보 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202610010008_operations.sql](../supabase/migrations/202610010008_operations.sql) | 입퇴사·공지·경조사 운영 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202610040009_verified_ceo_mail.sql](../supabase/migrations/202610040009_verified_ceo_mail.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202610040010_verified_mail_recipients.sql](../supabase/migrations/202610040010_verified_mail_recipients.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202610060011_defer_automatic_mail.sql](../supabase/migrations/202610060011_defer_automatic_mail.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202610060012_basic_leave.sql](../supabase/migrations/202610060012_basic_leave.sql) | 휴가 신청·승인·원장·근무일 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261118114126_employment_contracts.sql](../supabase/migrations/20261118114126_employment_contracts.sql) | 근로계약·본인 서명·회사 직인 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261119104141_contract_signature_evidence.sql](../supabase/migrations/20261119104141_contract_signature_evidence.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261120030704_company_seals.sql](../supabase/migrations/20261120030704_company_seals.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261120122253_asset_transfers.sql](../supabase/migrations/20261120122253_asset_transfers.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261120124228_expense_grid_workspace.sql](../supabase/migrations/20261120124228_expense_grid_workspace.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261120135814_restore_expense_payment_edit_window.sql](../supabase/migrations/20261120135814_restore_expense_payment_edit_window.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261123141334_expense_monthly_attachments.sql](../supabase/migrations/20261123141334_expense_monthly_attachments.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261124125833_expense_payment_cards.sql](../supabase/migrations/20261124125833_expense_payment_cards.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261124134708_employee_hr_documents.sql](../supabase/migrations/20261124134708_employee_hr_documents.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261124220933_hr_document_v1_transport_limit.sql](../supabase/migrations/20261124220933_hr_document_v1_transport_limit.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261124220945_employment_certificates.sql](../supabase/migrations/20261124220945_employment_certificates.sql) | 재직·퇴직증명서 요청과 고정 PDF | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261124221310_leave_holiday_calendar.sql](../supabase/migrations/20261124221310_leave_holiday_calendar.sql) | 휴가 신청·승인·원장·근무일 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261125132957_leave_sources_and_birthday.sql](../supabase/migrations/20261125132957_leave_sources_and_birthday.sql) | 휴가 신청·승인·원장·근무일 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261125133312_carryover_review.sql](../supabase/migrations/20261125133312_carryover_review.sql) | 공식 투입 근거에 따른 이월 대상 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261125133519_weekend_work_evidence.sql](../supabase/migrations/20261125133519_weekend_work_evidence.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261125235641_leave_validity_review.sql](../supabase/migrations/20261125235641_leave_validity_review.sql) | 휴가 신청·승인·원장·근무일 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261126024427_expense_route_presets.sql](../supabase/migrations/20261126024427_expense_route_presets.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261126030449_contract_due_dates_after_routes.sql](../supabase/migrations/20261126030449_contract_due_dates_after_routes.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261126045159_leave_benefit_review_apply.sql](../supabase/migrations/20261126045159_leave_benefit_review_apply.sql) | 휴가 신청·승인·원장·근무일 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261129121938_legacy_expense_archive.sql](../supabase/migrations/20261129121938_legacy_expense_archive.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261130013859_legacy_expense_batches.sql](../supabase/migrations/20261130013859_legacy_expense_batches.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261130023630_project_career_access.sql](../supabase/migrations/20261130023630_project_career_access.sql) | 직원이 작성하는 개인 경력과 프로필 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261130023712_independent_career_profiles.sql](../supabase/migrations/20261130023712_independent_career_profiles.sql) | 직원이 작성하는 개인 경력과 프로필 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261130023814_project_commercial_workspace.sql](../supabase/migrations/20261130023814_project_commercial_workspace.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261130024251_carryover_private_project_projection.sql](../supabase/migrations/20261130024251_carryover_private_project_projection.sql) | 공식 투입 근거에 따른 이월 대상 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261130031901_project_document_verified_finalize.sql](../supabase/migrations/20261130031901_project_document_verified_finalize.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/202612010001_master_review_crud.sql](../supabase/migrations/202612010001_master_review_crud.sql) | 원본 보존과 데이터 이관 후보 검토 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261201131129_payroll_records.sql](../supabase/migrations/20261201131129_payroll_records.sql) | 별도 권한으로 보호되는 급여·상여·인상 기록 | SQL 설명 문서 대응 / 원본 보존 |
| [supabase/migrations/20261201131138_retirement_certificates.sql](../supabase/migrations/20261201131138_retirement_certificates.sql) | 재직·퇴직증명서 요청과 고정 PDF | SQL 설명 문서 대응 / 원본 보존 |
| [tests/asset-fixture.ts](../tests/asset-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/asset-transfer-fixture.ts](../tests/asset-transfer-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/asset-transfers.test.ts](../tests/asset-transfers.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/assets.test.ts](../tests/assets.test.ts) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [tests/career-profile.test.ts](../tests/career-profile.test.ts) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [tests/carryover-project-privacy.test.ts](../tests/carryover-project-privacy.test.ts) | 공식 투입 근거에 따른 이월 대상 검토 | 한국어 업무 주석 적용 |
| [tests/carryover.test.ts](../tests/carryover.test.ts) | 공식 투입 근거에 따른 이월 대상 검토 | 한국어 업무 주석 적용 |
| [tests/certificates.test.ts](../tests/certificates.test.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [tests/company-seals.test.ts](../tests/company-seals.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/contract-register.test.ts](../tests/contract-register.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/contracts-fixture.ts](../tests/contracts-fixture.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [tests/contracts.test.ts](../tests/contracts.test.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [tests/database.test.ts](../tests/database.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/deferred-mail.test.ts](../tests/deferred-mail.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/domain-fixture.ts](../tests/domain-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/access.spec.ts](../tests/e2e/access.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/asset-transfers.spec.ts](../tests/e2e/asset-transfers.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/assets.spec.ts](../tests/e2e/assets.spec.ts) | 장비 보유·인계와 비밀 계정 정보 | 한국어 업무 주석 적용 |
| [tests/e2e/career-profile.spec.ts](../tests/e2e/career-profile.spec.ts) | 직원이 작성하는 개인 경력과 프로필 | 한국어 업무 주석 적용 |
| [tests/e2e/carryover.spec.ts](../tests/e2e/carryover.spec.ts) | 공식 투입 근거에 따른 이월 대상 검토 | 한국어 업무 주석 적용 |
| [tests/e2e/certificates.spec.ts](../tests/e2e/certificates.spec.ts) | 재직·퇴직증명서 요청과 고정 PDF | 한국어 업무 주석 적용 |
| [tests/e2e/compact-workspace.spec.ts](../tests/e2e/compact-workspace.spec.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [tests/e2e/contract-register.spec.ts](../tests/e2e/contract-register.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/contracts.spec.ts](../tests/e2e/contracts.spec.ts) | 근로계약·본인 서명·회사 직인 | 한국어 업무 주석 적용 |
| [tests/e2e/employees.spec.ts](../tests/e2e/employees.spec.ts) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [tests/e2e/expense-cards.spec.ts](../tests/e2e/expense-cards.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/expense-grid.spec.ts](../tests/e2e/expense-grid.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/expense-monthly.spec.ts](../tests/e2e/expense-monthly.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/expense-routes.spec.ts](../tests/e2e/expense-routes.spec.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [tests/e2e/expenses.spec.ts](../tests/e2e/expenses.spec.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [tests/e2e/fixtures.ts](../tests/e2e/fixtures.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/holiday.spec.ts](../tests/e2e/holiday.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/hr-documents.spec.ts](../tests/e2e/hr-documents.spec.ts) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [tests/e2e/leave-benefits.spec.ts](../tests/e2e/leave-benefits.spec.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/e2e/leave-experience.spec.ts](../tests/e2e/leave-experience.spec.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/e2e/leave-simulation.spec.ts](../tests/e2e/leave-simulation.spec.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/e2e/leave-sources.spec.ts](../tests/e2e/leave-sources.spec.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/e2e/leave.spec.ts](../tests/e2e/leave.spec.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/e2e/legacy-expenses.spec.ts](../tests/e2e/legacy-expenses.spec.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [tests/e2e/lifecycle.spec.ts](../tests/e2e/lifecycle.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/master-review.spec.ts](../tests/e2e/master-review.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/migration-review.spec.ts](../tests/e2e/migration-review.spec.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [tests/e2e/mock-supabase.ts](../tests/e2e/mock-supabase.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/my-page.spec.ts](../tests/e2e/my-page.spec.ts) | 로그인한 직원의 업무 현황 | 한국어 업무 주석 적용 |
| [tests/e2e/operations.spec.ts](../tests/e2e/operations.spec.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [tests/e2e/payroll.spec.ts](../tests/e2e/payroll.spec.ts) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [tests/e2e/project-commercial.spec.ts](../tests/e2e/project-commercial.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/projects.spec.ts](../tests/e2e/projects.spec.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [tests/e2e/retirement.spec.ts](../tests/e2e/retirement.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/seals.spec.ts](../tests/e2e/seals.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/ui-system.spec.ts](../tests/e2e/ui-system.spec.ts) | DXT Design System v2 공통 화면 표현 | 한국어 업무 주석 적용 |
| [tests/e2e/weekend-work.spec.ts](../tests/e2e/weekend-work.spec.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/e2e/workspaces.spec.ts](../tests/e2e/workspaces.spec.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [tests/employee-roles.test.ts](../tests/employee-roles.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/employees.test.ts](../tests/employees.test.ts) | 직원 기본정보와 별도 보호되는 인사정보 | 한국어 업무 주석 적용 |
| [tests/expense-batch-pages.test.ts](../tests/expense-batch-pages.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/expense-cards.test.ts](../tests/expense-cards.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/expense-fixture.ts](../tests/expense-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/expense-grid.test.ts](../tests/expense-grid.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/expense-migration-cli.test.ts](../tests/expense-migration-cli.test.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [tests/expense-monthly-fixture.ts](../tests/expense-monthly-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/expense-monthly.test.ts](../tests/expense-monthly.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/expense-routes.test.ts](../tests/expense-routes.test.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [tests/expense-source.test.ts](../tests/expense-source.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/expenses.test.ts](../tests/expenses.test.ts) | 직원별 월 경비·증빙·지급 잠금 | 한국어 업무 주석 적용 |
| [tests/holiday.test.ts](../tests/holiday.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/hr-document-boundary-fixture.ts](../tests/hr-document-boundary-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/hr-documents.test.ts](../tests/hr-documents.test.ts) | 직원별 비공개 인사서류 | 한국어 업무 주석 적용 |
| [tests/integrated-scopes.test.ts](../tests/integrated-scopes.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/leave-benefits-fixture.ts](../tests/leave-benefits-fixture.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave-benefits.test.ts](../tests/leave-benefits.test.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave-cross-slice.test.ts](../tests/leave-cross-slice.test.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave-experience.test.ts](../tests/leave-experience.test.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave-fixture.ts](../tests/leave-fixture.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave-simulation.test.ts](../tests/leave-simulation.test.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave-sources.test.ts](../tests/leave-sources.test.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave-validity-fixture.ts](../tests/leave-validity-fixture.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave-validity.test.ts](../tests/leave-validity.test.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/leave.test.ts](../tests/leave.test.ts) | 휴가 신청·승인·원장·근무일 | 한국어 업무 주석 적용 |
| [tests/legacy-dry-run.test.ts](../tests/legacy-dry-run.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/legacy-expense-fixture.ts](../tests/legacy-expense-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/legacy-expense.test.ts](../tests/legacy-expense.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/legacy-project-integration.test.ts](../tests/legacy-project-integration.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/legacy-workbook-fixture.ts](../tests/legacy-workbook-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/lifecycle.test.ts](../tests/lifecycle.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/master-review.test.ts](../tests/master-review.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/migration-review.test.ts](../tests/migration-review.test.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [tests/my-page-scope.test.ts](../tests/my-page-scope.test.ts) | 로그인한 직원의 업무 현황 | 한국어 업무 주석 적용 |
| [tests/operation-owner-pages.test.ts](../tests/operation-owner-pages.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/operations-fixture.ts](../tests/operations-fixture.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [tests/operations.test.ts](../tests/operations.test.ts) | 입퇴사·공지·경조사 운영 | 한국어 업무 주석 적용 |
| [tests/payroll.test.ts](../tests/payroll.test.ts) | 별도 권한으로 보호되는 급여·상여·인상 기록 | 한국어 업무 주석 적용 |
| [tests/performance/metrics.ts](../tests/performance/metrics.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/performance/pagination.check.ts](../tests/performance/pagination.check.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/performance/playwright.config.ts](../tests/performance/playwright.config.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/performance/results/after.json](../tests/performance/results/after.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [tests/performance/results/before.json](../tests/performance/results/before.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [tests/performance/results/issue58-after.json](../tests/performance/results/issue58-after.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [tests/performance/results/issue58-before.json](../tests/performance/results/issue58-before.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [tests/performance/seed.ts](../tests/performance/seed.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/performance/validation.config.ts](../tests/performance/validation.config.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/performance/workspace.perf.ts](../tests/performance/workspace.perf.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [tests/permissions.test.ts](../tests/permissions.test.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [tests/project-access.test.ts](../tests/project-access.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/project-commercial.test.ts](../tests/project-commercial.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/project-document-integrity.test.ts](../tests/project-document-integrity.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/project-fixture.ts](../tests/project-fixture.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/project-migration-preview.test.ts](../tests/project-migration-preview.test.ts) | 원본 보존과 데이터 이관 후보 검토 | 한국어 업무 주석 적용 |
| [tests/projects.test.ts](../tests/projects.test.ts) | 대표자 전용 공식 프로젝트·계약·투입 정보 | 한국어 업무 주석 적용 |
| [tests/retirement-certificate.test.ts](../tests/retirement-certificate.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/source-documentation.test.ts](../tests/source-documentation.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/weekend-work.test.ts](../tests/weekend-work.test.ts) | 애플리케이션 실행과 통합 검증 | 한국어 업무 주석 적용 |
| [tests/workspaces.test.ts](../tests/workspaces.test.ts) | 권한에 따른 메뉴·화면 진입과 공통 작업 공간 | 한국어 업무 주석 적용 |
| [tsconfig.json](../tsconfig.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |
| [vercel.json](../vercel.json) | 애플리케이션 실행과 통합 검증 | 설명 색인 (주석 비지원/문서·자산) |

## 실제 대표 함수 / 행 번호

- scripts/backfill-birthday-calendar.ts: [main:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/scripts/backfill-birthday-calendar.ts#L10)
- scripts/expense-migration.ts: [query:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/scripts/expense-migration.ts#L19) · [checkedQuery:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/scripts/expense-migration.ts#L30) · [prepareReport:35](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/scripts/expense-migration.ts#L35) · [report:42](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/scripts/expense-migration.ts#L42)
- scripts/legacy-dry-run.ts: [main:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/scripts/legacy-dry-run.ts#L10)
- scripts/project-migration-preview.ts: [run:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/scripts/project-migration-preview.ts#L12)
- src/app/[[...path]]/page.tsx: [ProtectedPage:37](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/%5B%5B...path%5D%5D/page.tsx#L37)
- src/app/actions/assets.ts: [kindCheck:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/assets.ts#L18) · [keyring:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/assets.ts#L20) · [saveAsset:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/assets.ts#L22) · [saveVault:29](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/assets.ts#L29)
- src/app/actions/career.ts: [saveCareerWorkspace:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/career.ts#L12) · [requestCareerUpdate:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/career.ts#L23)
- src/app/actions/employees.ts: [errorState:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/employees.ts#L17) · [saveEmployee:27](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/employees.ts#L27) · [savePrivate:52](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/employees.ts#L52) · [revealPrivate:68](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/employees.ts#L68)
- src/app/actions/expenses.ts: [failure:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/expenses.ts#L22) · [ownClaim:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/expenses.ts#L28) · [receiptFile:34](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/expenses.ts#L34) · [attach:42](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/expenses.ts#L42)
- src/app/actions/holidays.ts: [saveHoliday:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/holidays.ts#L14)
- src/app/actions/hr-documents.ts: [refresh:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/hr-documents.ts#L17) · [uploadHrDocument:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/hr-documents.ts#L19) · [archiveHrDocument:39](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/hr-documents.ts#L39)
- src/app/actions/leave.ts: [failure:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/leave.ts#L17) · [refresh:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/leave.ts#L19) · [submitLeave:21](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/leave.ts#L21) · [decideLeave:27](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/leave.ts#L27)
- src/app/actions/legacy-project.ts: [reviewLegacyProject:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/legacy-project.ts#L12)
- src/app/actions/operations.ts: [assertId:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/operations.ts#L18) · [assertKind:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/operations.ts#L20) · [failure:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/operations.ts#L22) · [rpc:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/operations.ts#L24)
- src/app/actions/project-commercial.ts: [failed:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/project-commercial.ts#L16) · [saveCommercial:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/project-commercial.ts#L18) · [archiveProject:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/project-commercial.ts#L23) · [uploadProjectDocument:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/project-commercial.ts#L28)
- src/app/actions/projects.ts: [failure:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/projects.ts#L16) · [saveProjectRecord:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/projects.ts#L25) · [deleteProjectRecord:51](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/projects.ts#L51)
- src/app/actions/weekend-work.ts: [refresh:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/weekend-work.ts#L18) · [submitWeekendWork:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/weekend-work.ts#L20) · [decideWeekendWork:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/actions/weekend-work.ts#L28)
- src/app/api/career/export/route.ts: [POST:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/career/export/route.ts#L13)
- src/app/api/certificates/[id]/pdf/route.ts: [GET:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/certificates/%5Bid%5D/pdf/route.ts#L9)
- src/app/api/contracts/[id]/pdf/route.ts: [GET:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/contracts/%5Bid%5D/pdf/route.ts#L9)
- src/app/api/contracts/seals/[id]/route.ts: [GET:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/contracts/seals/%5Bid%5D/route.ts#L9)
- src/app/api/cron/company-mail/route.ts: [GET:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/cron/company-mail/route.ts#L9)
- src/app/api/expenses/export/route.ts: [GET:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/expenses/export/route.ts#L11)
- src/app/api/expenses/receipts/[id]/route.ts: [GET:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/expenses/receipts/%5Bid%5D/route.ts#L11)
- src/app/api/expenses/template/route.ts: [GET:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/expenses/template/route.ts#L11)
- src/app/api/hr-documents/[id]/route.ts: [GET:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/hr-documents/%5Bid%5D/route.ts#L13)
- src/app/api/leave-simulation/route.ts: [POST:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/leave-simulation/route.ts#L16)
- src/app/api/migration-review/route.ts: [POST:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/migration-review/route.ts#L14)
- src/app/api/offboarding/documents/[id]/route.ts: [GET:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/offboarding/documents/%5Bid%5D/route.ts#L11)
- src/app/api/payroll/export/route.ts: [GET:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/payroll/export/route.ts#L12)
- src/app/api/projects/[id]/excel/route.ts: [authorized:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/projects/%5Bid%5D/excel/route.ts#L16) · [GET:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/projects/%5Bid%5D/excel/route.ts#L18) · [POST:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/projects/%5Bid%5D/excel/route.ts#L22)
- src/app/api/projects/documents/[id]/route.ts: [GET:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/api/projects/documents/%5Bid%5D/route.ts#L13)
- src/app/auth/callback/route.ts: [GET:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/auth/callback/route.ts#L11)
- src/app/error.tsx: [ErrorPage:8](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/error.tsx#L8)
- src/app/layout.tsx: [RootLayout:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/layout.tsx#L15)
- src/app/login/actions.ts: [signIn:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/login/actions.ts#L12) · [signOut:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/login/actions.ts#L22)
- src/app/login/page.tsx: [Login:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/login/page.tsx#L11)
- src/app/not-found.tsx: [NotFound:8](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/app/not-found.tsx#L8)
- src/components/app-shell.tsx: [Icon:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/app-shell.tsx#L15) · [AppShell:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/app-shell.tsx#L17)
- src/components/assets/employee-panel.tsx: [EmployeeAssets:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/employee-panel.tsx#L11)
- src/components/assets/forms.tsx: [Field:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/forms.tsx#L14) · [AssetForm:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/forms.tsx#L16) · [VaultForm:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/forms.tsx#L26) · [RevealSecret:35](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/forms.tsx#L35)
- src/components/assets/my-assets.tsx: [TransferCard:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/my-assets.tsx#L17) · [MyAssets:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/my-assets.tsx#L23)
- src/components/assets/screens.tsx: [Heading:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/screens.tsx#L17) · [Notice:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/screens.tsx#L19) · [Badge:21](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/screens.tsx#L21) · [AssetList:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/assets/screens.tsx#L25)
- src/components/brand.tsx: [Brand:8](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/brand.tsx#L8)
- src/components/career/screens.tsx: [CareerWorkspaceScreen:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/career/screens.tsx#L14) · [CareerAdminScreen:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/career/screens.tsx#L16) · [CareerProfileTab:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/career/screens.tsx#L18)
- src/components/career/workspace.tsx: [CareerEditor:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/career/workspace.tsx#L16) · [CareerSelection:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/career/workspace.tsx#L30)
- src/components/carryover/screen.tsx: [CarryoverScreen:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/carryover/screen.tsx#L9)
- src/components/carryover/workspace.tsx: [CarryoverWorkspace:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/carryover/workspace.tsx#L14)
- src/components/certificates/screen.tsx: [CertificateScreen:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/certificates/screen.tsx#L10)
- src/components/certificates/workspace.tsx: [CertificateWorkspace:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/certificates/workspace.tsx#L16)
- src/components/contracts/forms.tsx: [Result:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/forms.tsx#L14) · [ContractControl:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/forms.tsx#L16) · [ContractRevision:21](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/forms.tsx#L21) · [ContractCreate:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/forms.tsx#L24)
- src/components/contracts/register.tsx: [ContractRegister:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/register.tsx#L14)
- src/components/contracts/screens.tsx: [Status:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/screens.tsx#L20) · [ContractTable:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/screens.tsx#L22) · [EmployeeContractTab:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/screens.tsx#L24) · [Stepper:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/screens.tsx#L26)
- src/components/contracts/seal-form.tsx: [SealForm:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/seal-form.tsx#L13)
- src/components/contracts/seal-screen.tsx: [SealScreen:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/contracts/seal-screen.tsx#L12)
- src/components/employees/forms.tsx: [Feedback:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/employees/forms.tsx#L14) · [Field:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/employees/forms.tsx#L18) · [PrivateInputs:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/employees/forms.tsx#L26) · [EmployeeForm:33](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/employees/forms.tsx#L33)
- src/components/employees/screens.tsx: [Status:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/employees/screens.tsx#L22) · [Person:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/employees/screens.tsx#L26) · [EmployeeList:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/employees/screens.tsx#L30) · [EmployeeEditor:53](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/employees/screens.tsx#L53)
- src/components/expenses/card-manager.tsx: [CardManager:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/card-manager.tsx#L13)
- src/components/expenses/forms.tsx: [Field:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/forms.tsx#L13) · [submit:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/forms.tsx#L15) · [ExpenseForm:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/forms.tsx#L19) · [ClaimAction:42](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/forms.tsx#L42)
- src/components/expenses/grid.tsx: [AmountInput:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/grid.tsx#L26) · [ExpenseGrid:61](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/grid.tsx#L61)
- src/components/expenses/import-dialog.tsx: [ExpenseImport:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/import-dialog.tsx#L13)
- src/components/expenses/legacy-project-mapping.tsx: [LegacyProjectMapping:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/legacy-project-mapping.tsx#L11)
- src/components/expenses/legacy-review.tsx: [LegacyExpenseReview:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/legacy-review.tsx#L14)
- src/components/expenses/route-manager.tsx: [RouteManager:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/route-manager.tsx#L14)
- src/components/expenses/screens.tsx: [Policy:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/screens.tsx#L23) · [LockPolicy:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/screens.tsx#L25) · [Badge:27](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/screens.tsx#L27) · [ExpenseList:29](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/expenses/screens.tsx#L29)
- src/components/hr-documents/panel.tsx: [Submit:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/hr-documents/panel.tsx#L15) · [Archive:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/hr-documents/panel.tsx#L17) · [HrDocumentsPanel:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/hr-documents/panel.tsx#L19) · [UploadForm:29](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/hr-documents/panel.tsx#L29)
- src/components/leave-benefits/screen.tsx: [LeaveBenefitsScreen:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave-benefits/screen.tsx#L10)
- src/components/leave-benefits/workspace.tsx: [Feedback:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave-benefits/workspace.tsx#L12) · [Reversal:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave-benefits/workspace.tsx#L14) · [WorkCancellation:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave-benefits/workspace.tsx#L20) · [BenefitWorkspace:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave-benefits/workspace.tsx#L22)
- src/components/leave-simulation/screen.tsx: [LeaveSimulationScreen:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave-simulation/screen.tsx#L9)
- src/components/leave-simulation/workspace.tsx: [LeaveSimulationWorkspace:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave-simulation/workspace.tsx#L16)
- src/components/leave/forms.tsx: [Feedback:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/forms.tsx#L18) · [RequestForm:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/forms.tsx#L20) · [DecisionForm:47](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/forms.tsx#L47) · [ApprovalTable:55](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/forms.tsx#L55)
- src/components/leave/holidays.tsx: [Editor:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/holidays.tsx#L13) · [HolidayWorkspace:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/holidays.tsx#L23)
- src/components/leave/promotion-guide.tsx: [PromotionGuide:7](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/promotion-guide.tsx#L7)
- src/components/leave/screens.tsx: [Heading:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/screens.tsx#L24) · [Saved:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/screens.tsx#L26) · [yearFor:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/screens.tsx#L28) · [Year:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/screens.tsx#L30)
- src/components/leave/weekend-forms.tsx: [Registration:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/weekend-forms.tsx#L13) · [Decision:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/weekend-forms.tsx#L23) · [WeekendWorkspace:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/weekend-forms.tsx#L25)
- src/components/leave/weekend-screen.tsx: [WeekendScreen:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/leave/weekend-screen.tsx#L13)
- src/components/migration/screen.tsx: [MigrationReviewScreen:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/migration/screen.tsx#L10)
- src/components/migration/workspace.tsx: [MigrationReview:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/migration/workspace.tsx#L14)
- src/components/my-page/screen.tsx: [Count:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/my-page/screen.tsx#L14) · [Content:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/my-page/screen.tsx#L16) · [RecentAnnouncements:31](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/my-page/screen.tsx#L31) · [MyPage:37](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/my-page/screen.tsx#L37)
- src/components/operations/forms.tsx: [Field:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/forms.tsx#L15) · [Feedback:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/forms.tsx#L17) · [OperationStart:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/forms.tsx#L19) · [TaskEditor:21](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/forms.tsx#L21)
- src/components/operations/lifecycle-screen.tsx: [LifecycleScreen:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/lifecycle-screen.tsx#L16)
- src/components/operations/lifecycle-workspace.tsx: [LifecycleWorkspace:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/lifecycle-workspace.tsx#L15)
- src/components/operations/screens.tsx: [Heading:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/screens.tsx#L16) · [Saved:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/screens.tsx#L18) · [Badge:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/screens.tsx#L20) · [OperationsScreen:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/operations/screens.tsx#L24)
- src/components/payroll/screen.tsx: [PayrollScreen:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/payroll/screen.tsx#L13)
- src/components/payroll/workspace.tsx: [PayrollWorkspace:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/payroll/workspace.tsx#L16)
- src/components/projects/commercial-workspace.tsx: [CommercialWorkspace:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/commercial-workspace.tsx#L16)
- src/components/projects/employee-tab.tsx: [EmployeeProjectTab:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/employee-tab.tsx#L9)
- src/components/projects/forms.tsx: [Feedback:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/forms.tsx#L14) · [Field:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/forms.tsx#L16) · [StatusField:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/forms.tsx#L26) · [ProjectForm:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/forms.tsx#L28)
- src/components/projects/screens.tsx: [Heading:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/screens.tsx#L25) · [Notice:27](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/screens.tsx#L27) · [Badge:29](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/screens.tsx#L29) · [ProjectList:35](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/projects/screens.tsx#L35)
- src/components/ui/navigation-panel.tsx: [NavigationPanel:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/navigation-panel.tsx#L9)
- src/components/ui/primitives.tsx: [Button:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/primitives.tsx#L10) · [PageHeader:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/primitives.tsx#L14) · [StatusTag:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/primitives.tsx#L20) · [SectionCard:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/primitives.tsx#L22)
- src/components/ui/workspace.tsx: [WorkToolbar:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/workspace.tsx#L11) · [SearchInput:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/workspace.tsx#L16) · [FilterPopover:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/workspace.tsx#L18) · [Modal:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/ui/workspace.tsx#L25)
- src/components/workspace-navigation.tsx: [NavigationPending:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/workspace-navigation.tsx#L9) · [WorkspaceNavigation:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/components/workspace-navigation.tsx#L14)
- src/lib/assets/data.ts: [assets:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/assets/data.ts#L13) · [assetRecord:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/assets/data.ts#L20) · [vaultEntries:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/assets/data.ts#L22) · [assetEmployees:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/assets/data.ts#L24)
- src/lib/assets/validation.ts: [textField:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/assets/validation.ts#L9) · [uuidField:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/assets/validation.ts#L14) · [assetInput:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/assets/validation.ts#L16) · [vaultInput:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/assets/validation.ts#L24)
- src/lib/auth/access.ts: [requireCapability:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/auth/access.ts#L28)
- src/lib/auth/config.ts: [authConfig:7](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/auth/config.ts#L7) · [appOrigin:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/auth/config.ts#L13)
- src/lib/career/data.ts: [careerRows:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/career/data.ts#L14) · [careerWorkspace:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/career/data.ts#L18) · [careerAdminData:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/career/data.ts#L25)
- src/lib/career/export.ts: [careerWorkbook:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/career/export.ts#L9)
- src/lib/career/types.ts: [elapsedMonths:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/career/types.ts#L13)
- src/lib/carryover/actions.ts: [saveCarryover:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/carryover/actions.ts#L12)
- src/lib/carryover/data.ts: [carryoverWorkspace:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/carryover/data.ts#L12)
- src/lib/carryover/types.ts: [carryoverGuidance:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/carryover/types.ts#L14)
- src/lib/certificates/actions.ts: [certificateAction:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/certificates/actions.ts#L14)
- src/lib/certificates/data.ts: [certificates:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/certificates/data.ts#L15) · [certificate:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/certificates/data.ts#L17)
- src/lib/certificates/limits.ts: [assertCertificatePdfSize:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/certificates/limits.ts#L12)
- src/lib/certificates/pdf.ts: [certificatePdf:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/certificates/pdf.ts#L13)
- src/lib/certificates/storage.ts: [issueCertificate:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/certificates/storage.ts#L16) · [downloadCertificate:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/certificates/storage.ts#L25)
- src/lib/contracts/actions.ts: [saveTemplate:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/actions.ts#L22) · [createContracts:27](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/actions.ts#L27) · [contractAction:32](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/actions.ts#L32)
- src/lib/contracts/data.ts: [contractList:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/data.ts#L18) · [contractDetail:27](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/data.ts#L27) · [contractTemplates:47](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/data.ts#L47)
- src/lib/contracts/pdf.ts: [sfnt:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/pdf.ts#L16) · [contractPdf:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/pdf.ts#L30)
- src/lib/contracts/reason.ts: [readContractReason:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/reason.ts#L10)
- src/lib/contracts/register.ts: [matchesContract:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/register.ts#L13)
- src/lib/contracts/seal-actions.ts: [uploadCompanySeal:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/seal-actions.ts#L16) · [deactivateCompanySeal:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/seal-actions.ts#L30)
- src/lib/contracts/seal-image.ts: [normalizeSeal:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/seal-image.ts#L12)
- src/lib/contracts/seals.ts: [companySeals:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/seals.ts#L15) · [sealBytes:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/seals.ts#L18) · [previewSeal:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/seals.ts#L26)
- src/lib/contracts/storage.ts: [finalizeContract:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/storage.ts#L15) · [downloadContract:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/contracts/storage.ts#L28)
- src/lib/employees/data.ts: [employeeClient:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/data.ts#L15) · [organizations:21](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/data.ts#L21) · [getEmployee:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/data.ts#L28) · [directoryFilters:39](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/data.ts#L39)
- src/lib/employees/encryption.ts: [parseKeyring:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/encryption.ts#L10) · [encryptValue:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/encryption.ts#L25) · [decryptValue:33](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/encryption.ts#L33)
- src/lib/employees/validation.ts: [validDate:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/validation.ts#L14) · [text:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/validation.ts#L18) · [versionFrom:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/validation.ts#L20) · [employeeInput:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/employees/validation.ts#L26)
- src/lib/expenses/batch-pages.ts: [expenseBatchPages:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/batch-pages.ts#L9)
- src/lib/expenses/cards.ts: [cardValues:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/cards.ts#L10)
- src/lib/expenses/data.ts: [expenseRows:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/data.ts#L17) · [rowsWithClient:21](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/data.ts#L21) · [relatedRows:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/data.ts#L26) · [children:37](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/data.ts#L37)
- src/lib/expenses/grid.ts: [blankRow:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/grid.ts#L11) · [gridProblems:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/grid.ts#L13) · [duplicateRow:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/grid.ts#L22) · [importRows:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/grid.ts#L24)
- src/lib/expenses/routes.ts: [inCategory:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/routes.ts#L13) · [routeValues:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/routes.ts#L15) · [applyRoute:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/routes.ts#L22)
- src/lib/expenses/transport.ts: [checkExpenseUpload:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/transport.ts#L9)
- src/lib/expenses/validation.ts: [localDate:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/validation.ts#L10) · [today:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/validation.ts#L12) · [monthAge:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/validation.ts#L14) · [deadline:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/validation.ts#L16)
- src/lib/expenses/workbook.ts: [checkArchive:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/workbook.ts#L17) · [scalar:36](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/workbook.ts#L36) · [dateValue:44](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/workbook.ts#L44) · [purpose:55](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/expenses/workbook.ts#L55)
- src/lib/hr-documents/data.ts: [documentScope:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/hr-documents/data.ts#L14) · [hrDocuments:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/hr-documents/data.ts#L23)
- src/lib/hr-documents/storage.ts: [uploadHrObject:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/hr-documents/storage.ts#L12) · [readHrObject:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/hr-documents/storage.ts#L17)
- src/lib/hr-documents/validation.ts: [validateDocument:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/hr-documents/validation.ts#L12)
- src/lib/leave-benefits/actions.ts: [failure:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-benefits/actions.ts#L15) · [refresh:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-benefits/actions.ts#L17) · [previewBenefit:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-benefits/actions.ts#L19) · [applyBenefit:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-benefits/actions.ts#L24)
- src/lib/leave-benefits/data.ts: [benefitData:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-benefits/data.ts#L13)
- src/lib/leave-simulation/data.ts: [simulationData:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-simulation/data.ts#L12)
- src/lib/leave-simulation/engine.ts: [validDay:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-simulation/engine.ts#L18) · [plus:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-simulation/engine.ts#L24) · [tenure:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-simulation/engine.ts#L26) · [requiredPeriods:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-simulation/engine.ts#L30)
- src/lib/leave-simulation/export.ts: [exportSimulation:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-simulation/export.ts#L9)
- src/lib/leave-simulation/input.ts: [parseCriteria:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-simulation/input.ts#L12) · [safeEvidence:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave-simulation/input.ts#L20)
- src/lib/leave/data.ts: [leaveRpc:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/data.ts#L14) · [ownEmployee:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/data.ts#L16) · [today:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/data.ts#L18) · [summary:20](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/data.ts#L20)
- src/lib/leave/experience.ts: [balanceExperience:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/experience.ts#L10) · [requestExperience:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/experience.ts#L24) · [annualGrantEvidence:40](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/experience.ts#L40)
- src/lib/leave/holidays.ts: [holidayData:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/holidays.ts#L12)
- src/lib/leave/validation.ts: [workingDays:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/validation.ts#L9) · [leaveInput:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/validation.ts#L15) · [decisionItems:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/validation.ts#L26)
- src/lib/leave/weekend-data.ts: [weekendRecord:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/weekend-data.ts#L14) · [weekendData:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/weekend-data.ts#L16)
- src/lib/leave/weekend.ts: [minuteValue:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/leave/weekend.ts#L13)
- src/lib/migration/dry-run.ts: [canonical:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/dry-run.ts#L17) · [object:34](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/dry-run.ts#L34) · [string:36](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/dry-run.ts#L36) · [integer:38](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/dry-run.ts#L38)
- src/lib/migration/expense-source.ts: [decimal:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/expense-source.ts#L19) · [format:28](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/expense-source.ts#L28) · [exactAmount:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/expense-source.ts#L30) · [sumExactAmounts:32](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/expense-source.ts#L32)
- src/lib/migration/review.ts: [previewMigration:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/review.ts#L13) · [boundedBody:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/migration/review.ts#L22)
- src/lib/my-page/data.ts: [myPageData:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/my-page/data.ts#L13)
- src/lib/operations/data.ts: [readRows:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/data.ts#L17) · [operationPeople:22](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/data.ts#L22) · [operationCases:24](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/data.ts#L24) · [operationDetail:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/data.ts#L26)
- src/lib/operations/lifecycle-data.ts: [lifecycleData:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/lifecycle-data.ts#L18)
- src/lib/operations/lifecycle.ts: [lifecycleReadiness:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/lifecycle.ts#L9) · [loadLifecycleTasks:18](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/lifecycle.ts#L18)
- src/lib/operations/mail-server.ts: [runCompanyMail:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/mail-server.ts#L12)
- src/lib/operations/mail.ts: [cronAuthorized:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/mail.ts#L14) · [encodedSubject:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/mail.ts#L17) · [rawMessage:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/mail.ts#L19) · [dispatchMail:21](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/mail.ts#L21)
- src/lib/operations/owner-pages.ts: [loadTaskOwners:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/owner-pages.ts#L15)
- src/lib/operations/service.ts: [operationsService:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/service.ts#L9)
- src/lib/operations/validation.ts: [field:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/validation.ts#L9) · [uuid:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/validation.ts#L11) · [dateInput:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/validation.ts#L13) · [taskInput:15](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/operations/validation.ts#L15)
- src/lib/payroll/actions.ts: [savePayroll:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/payroll/actions.ts#L14)
- src/lib/payroll/data.ts: [payrollData:13](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/payroll/data.ts#L13)
- src/lib/payroll/validation.ts: [validatePayroll:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/payroll/validation.ts#L12) · [currentPayroll:31](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/payroll/validation.ts#L31) · [payrollSummary:33](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/payroll/validation.ts#L33)
- src/lib/permissions.ts: [capabilitiesFor:40](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/permissions.ts#L40) · [can:56](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/permissions.ts#L56) · [parseMembership:62](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/permissions.ts#L62)
- src/lib/project-migration/dry-run.ts: [masterIndex:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/project-migration/dry-run.ts#L23) · [text:31](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/project-migration/dry-run.ts#L31) · [date:37](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/project-migration/dry-run.ts#L37) · [decimal:42](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/project-migration/dry-run.ts#L42)
- src/lib/projects/access.ts: [canReadCareerFor:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/access.ts#L11)
- src/lib/projects/commercial-data.ts: [commercialRows:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial-data.ts#L11) · [projectCommercial:16](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial-data.ts#L16)
- src/lib/projects/commercial-excel.ts: [commercialWorkbook:11](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial-excel.ts#L11) · [previewCommercialWorkbook:23](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial-excel.ts#L23)
- src/lib/projects/commercial-storage.ts: [uploadProjectObject:12](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial-storage.ts#L12) · [readProjectObject:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial-storage.ts#L14) · [finishVerifiedProjectDocument:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial-storage.ts#L19)
- src/lib/projects/commercial.ts: [inputDecimal:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial.ts#L17) · [sumAmounts:25](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial.ts#L25) · [date:30](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial.ts#L30) · [text:36](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/commercial.ts#L36)
- src/lib/projects/coverage.ts: [coveredPeriods:9](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/coverage.ts#L9)
- src/lib/projects/data.ts: [allRows:14](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/data.ts#L14) · [projectData:26](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/data.ts#L26) · [careerData:39](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/data.ts#L39) · [projectExtensions:46](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/data.ts#L46)
- src/lib/projects/types.ts: [isCurrent:17](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/types.ts#L17) · [todayInSeoul:19](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/types.ts#L19)
- src/lib/projects/validation.ts: [projectInput:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/projects/validation.ts#L10)
- src/lib/routes.ts: [resolveRoute:104](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/routes.ts#L104) · [navigationFor:112](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/routes.ts#L112) · [safeReturnPath:116](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/routes.ts#L116)
- src/lib/workspaces.ts: [workspacesFor:36](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/workspaces.ts#L36) · [workspaceFor:38](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/workspaces.ts#L38) · [modeFor:40](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/lib/workspaces.ts#L40)
- src/proxy.ts: [proxy:10](https://github.com/Naeun-Ouh/dxt-hr/blob/codex/issue-67-completion/src/proxy.ts#L10)
