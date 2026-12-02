# SQL 원본 설명 및 적용 순서

기존 migration은 이미 적용된 환경의 체크섬을 보존합니다. 이 문서는 전체 파일의 변경 대상을 색인합니다. 읽는 순서: 테이블(저장 항목) → 제약(잘못된 입력 차단) → RLS(행 조회 범위) → RPC(검증된 업무 처리) → 감사 이력. 공개 RPC의 security definer는 권한 검사를 생략할 수 있다는 의미가 아닙니다. 신규 파일도 hosted 적용하지 않았습니다.

### supabase/migrations/202609300001_foundation.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 202609300001_foundation.sql
- 변경 대상: `public.app_memberships`, `read_own_membership`
- 원본 SHA-256: `b8c4ba4e6696c53a8d252e64a2270c05f64dd6db20ae0f54f3e22d10df44c2a0`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202609300002_employees.sql

- 목적: 직원 기본정보와 별도 보호되는 인사정보. 파일명: 202609300002_employees.sql
- 변경 대상: `public.organization`, `public.employee`, `public.employee_birth_detail`, `public.employee_private_hr`, `public.audit_log`, `public.has_app_capability`, `organization_read`, `organization_insert`, `organization_update`, `employee_read`, `employee_insert`, `employee_update`, `birth_access`, `private_read`, `private_insert`, `private_update`, `audit_read`, `public.audit_employee_change`, `employee_audit`, `organization_audit`, `birth_audit`, `private_audit`, `public.validate_organization_parent`, `organization_parent_check`, `public.touch_employee_updated_at`, `employee_updated`, `public.save_employee_profile`, `public.save_private_hr`, `public.record_private_hr_view`, `public.record_birth_view`
- 원본 SHA-256: `5c40e2df21b702c9f636ec74bb44a4d3aa7aa7cf92737b71a27222f68ad38b89`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202609300003_employee_roles.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 202609300003_employee_roles.sql
- 변경 대상: `public.employee_role`, `employee_role_read`, `employee_role_insert`, `employee_role_update`, `employee_role_delete`, `employee_role_audit`, `public.require_employee_roles`, `public.save_employee_profile`
- 원본 SHA-256: `28ba375000da9cea9af5fd6cdd82c11b75061fe60b9219f8307f350b0789e44f`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202609300004_projects.sql

- 목적: 대표자 전용 공식 프로젝트·계약·투입 정보. 파일명: 202609300004_projects.sql
- 변경 대상: `public.has_app_capability`, `public.current_employee_id`, `public.can_read_assignment`, `public.project`, `public.project_assignment`, `public.project_extension`, `public.career`, `assignment_read`, `project_read`, `extension_read`, `career_read`, `public.project_integrity`, `assignment_integrity`, `project_integrity`, `career_integrity`, `public.project_audit`, `project_audit`, `assignment_audit`, `career_audit`, `public.save_project`, `public.save_assignment`, `public.save_career`, `public.delete_project_record`
- 원본 SHA-256: `5dcc2c427fd81d8f44e6f3fb6c46d02ad8678534384961721b97bcab4d3ef98d`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202609300005_team_career_read.sql

- 목적: 직원이 작성하는 개인 경력과 프로필. 파일명: 202609300005_team_career_read.sql
- 변경 대상: `public.can_read_career`, `career_read`
- 원본 SHA-256: `49c6116f1dca54abf39a7e7cc7c898b44f65ef5f0b2186d7e1fbe70b73ce096b`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202610010006_expenses.sql

- 목적: 직원별 월 경비·증빙·지급 잠금. 파일명: 202610010006_expenses.sql
- 변경 대상: `public.has_app_capability`, `public.expense_today`, `public.expense_deadline`, `public.expense_claim`, `public.expense_attachment`, `public.expense_item`, `public.expense_attendee`, `public.vehicle_travel_detail`, `public.expense_editable`, `public.can_read_expense`, `expense_claim_read`, `expense_item_read`, `expense_attachment_read`, `expense_attendee_read`, `vehicle_read`, `public.ensure_expense_claim`, `public.reserve_expense_attachment`, `expense_object_read`, `expense_object_insert`, `public.finish_expense_attachment`, `public.save_expense_items`, `public.submit_expense_claim`, `public.manage_expense_claim`, `public.expense_dining_available`
- 원본 SHA-256: `c6ed8822c3e74ffc5430940547725c00ea2cf804e9efaddc5b3de0a95b805597`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202610010007_assets.sql

- 목적: 장비 보유·인계와 비밀 계정 정보. 파일명: 202610010007_assets.sql
- 변경 대상: `public.has_app_capability`, `public.asset`, `public.asset_assignment`, `public.asset_event`, `public.vault_entry`, `public.vault_secret`, `asset_read`, `assignment_read`, `event_read`, `vault_read`, `public.save_asset`, `public.delete_asset`, `public.save_vault_entry`, `public.reveal_vault_entry`, `public.delete_vault_entry`
- 원본 SHA-256: `ef2d1af003ff31d3ec1fec7954febd86e1e401ded34db3703923b97c819dc6eb`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202610010008_operations.sql

- 목적: 입퇴사·공지·경조사 운영. 파일명: 202610010008_operations.sql
- 변경 대상: `public.has_app_capability`, `public.operation_case`, `public.operation_task`, `public.operation_task_owner`, `public.operation_history`, `public.resignation_private`, `public.resignation_document`, `public.can_manage_case`, `public.announcement`, `public.family_registration`, `public.family_post`, `public.birthday_template`, `public.birthday_calendar`, `public.company_mail_delivery`, `operation_case_read`, `operation_task_read`, `operation_owner_read`, `operation_history_read`, `resignation_version_read`, `resignation_document_read`, `announcement_read`, `family_registration_read`, `family_post_read`, `birthday_template_read`, `public.start_operation`, `public.save_operation_task`, `public.save_operation_case`, `public.save_resignation_reason`, `public.reveal_resignation_reason`, `public.reserve_resignation_document`, `resignation_storage_insert`, `public.finish_resignation_document`, `public.record_resignation_download`, `public.save_announcement`, `public.save_family_registration`, `public.publish_family_post`, `public.save_birthday_template`, `public.invalidate_birthday_calendar`, `birthday_calendar_invalidate`, `public.save_employee_with_birthday`, `public.backfill_birthday_calendar`, `public.company_mail_now`, `public.enqueue_company_mail`, `public.claim_company_mail`, `public.finish_company_mail`, `public.family_notification_status`
- 원본 SHA-256: `180e46bfd76e92ea354c7c7507398d8413faee8b006e57e0ad7b9ff1d57780d6`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202610040009_verified_ceo_mail.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 202610040009_verified_ceo_mail.sql
- 변경 대상: `public.claim_company_mail`
- 원본 SHA-256: `1f6cfeaa20776f81ef07621d7b5f062c591ab2af7e460a34d0b31496876e3cd5`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202610040010_verified_mail_recipients.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 202610040010_verified_mail_recipients.sql
- 변경 대상: `public.claim_company_mail`
- 원본 SHA-256: `f2539ed51032b4829b0c473216d71986f5df6e411276e71c88361f0a561f8900`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202610060011_defer_automatic_mail.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 202610060011_defer_automatic_mail.sql
- 변경 대상: 
- 원본 SHA-256: `1f916823dc586cc2cf178b37961e6f59cc2fd9b6dbf1b8b01a190d9b30e9d00f`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202610060012_basic_leave.sql

- 목적: 휴가 신청·승인·원장·근무일. 파일명: 202610060012_basic_leave.sql
- 변경 대상: `public.has_app_capability`, `public.leave_today`, `public.leave_team_scope`, `public.leave_reviewer`, `public.leave_private_scope`, `public.leave_account`, `public.leave_request`, `public.leave_ledger`, `public.leave_history`, `leave_account_read`, `leave_ledger_read`, `leave_request_read`, `leave_history_read`, `public.leave_days`, `public.leave_summary`, `public.submit_leave`, `public.review_leave`, `public.adjust_leave`, `public.leave_calendar`
- 원본 SHA-256: `08ba697fc8e2780bcecbc7d96353902e9a02bd9445af2d6096e8690c4cfc011d`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261118114126_employment_contracts.sql

- 목적: 근로계약·본인 서명·회사 직인. 파일명: 20261118114126_employment_contracts.sql
- 변경 대상: `public.has_app_capability`, `public.employment_contract_template`, `public.employment_contract`, `public.employment_contract_version`, `public.employment_contract_signature`, `public.employment_contract_event`, `public.contract_scope`, `public.contract_immutable`, `public.contract_guard`, `contract_guard`, `contract_version_immutable`, `contract_signature_immutable`, `contract_event_immutable`, `contract_template_immutable`, `contract_read`, `contract_version_read`, `contract_template_read`, `contract_signature_read`, `contract_event_read`, `public.create_contract_template`, `public.create_employment_contracts`, `public.revise_employment_contract`, `public.transition_employment_contract`, `public.sign_employee_contract`, `public.sign_company_contract`, `public.complete_employment_contract`
- 원본 SHA-256: `69c9d0a858aa18bdabbc45be10d6fc705d90d0691b1d02078cbd80ddfd329ea1`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261119104141_contract_signature_evidence.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261119104141_contract_signature_evidence.sql
- 변경 대상: `public.employment_contract_signature`, `private.contract_signing_evidence`, `public.sign_employee_contract`, `public.sign_company_contract`
- 원본 SHA-256: `cf4ae93f35b129b2e36989c076fe1f53e47bd72993cb1b67e0b1f480887b4f99`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261120030704_company_seals.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261120030704_company_seals.sql
- 변경 대상: `public.company_seal`, `public.company_seal_event`, `seal_manage_read`, `seal_event_read`, `private.guard_company_seal`, `seal_guard`, `seal_event_immutable`, `public.reserve_company_seal`, `public.activate_company_seal`, `public.deactivate_company_seal`, `public.employment_contract_signature`, `private.snapshot_company_signature`, `company_signature_snapshot`
- 원본 SHA-256: `db83e17caf4a96866da142bf015f290b4ff5f1258c213cd65b3c24673753f320`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261120122253_asset_transfers.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261120122253_asset_transfers.sql
- 변경 대상: `public.asset_assignment`, `assignment_read`, `public.asset_transfer`, `transfer_read`, `public.asset_event`, `public.guard_asset_assignment`, `guard_asset_assignment`, `public.save_asset`, `public.request_asset_transfer`, `public.resolve_asset_transfer`
- 원본 SHA-256: `8f04100150e1f9079c4e049b540e3840e217c5b8705ab1327332824f123573c8`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261120124228_expense_grid_workspace.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261120124228_expense_grid_workspace.sql
- 변경 대상: `public.expense_item`, `public.expense_account_category`, `expense_account_read`, `public.expense_editable`, `public.save_expense_items`, `public.submit_expense_claim`, `public.save_expense_grid`
- 원본 SHA-256: `cbd2064b0d8cfcdfa0d407b2086f08366b89db2ad23f15a0846e21035487f6ad`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261120135814_restore_expense_payment_edit_window.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261120135814_restore_expense_payment_edit_window.sql
- 변경 대상: `public.expense_editable`, `public.guard_submitted_expense_evidence`, `expense_submitted_evidence`
- 원본 SHA-256: `b042579ac6e3a5af725b7931e30b157d7e4038fbe5c7d5f03e3ef86375ee6046`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261123141334_expense_monthly_attachments.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261123141334_expense_monthly_attachments.sql
- 변경 대상: `public.expense_attachment`, `expense_attachment_read`, `expense_object_read`, `expense_object_insert`, `public.reserve_expense_attachment`, `public.finish_expense_attachment`, `public.remove_expense_attachment`, `public.submit_expense_claim`
- 원본 SHA-256: `d30d4a69fbccf56aa6ce62e4acdc04405f2e466e732ef3477b408ac230851c7c`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261124125833_expense_payment_cards.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261124125833_expense_payment_cards.sql
- 변경 대상: `public.expense_payment_card`, `expense_payment_card_own`, `public.expense_item`, `public.save_expense_payment_card`, `public.save_expense_items`
- 원본 SHA-256: `101497bbacfc55877eb05d611d5ebe470e2cc54d89f0318e128a099a2d5aabb7`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261124134708_employee_hr_documents.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261124134708_employee_hr_documents.sql
- 변경 대상: `public.employee_hr_document`, `public.employee_hr_document_event`, `hr_document_read`, `hr_document_event_read`, `private.guard_hr_document`, `hr_document_guard`, `hr_document_event_guard`, `public.reserve_hr_document`, `public.finish_hr_document`, `public.archive_hr_document`, `public.access_hr_document`
- 원본 SHA-256: `17d8cc598db76416703c97bd771baf1f8b80fa407a0d5e5959cf56213914a688`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261124220933_hr_document_v1_transport_limit.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261124220933_hr_document_v1_transport_limit.sql
- 변경 대상: `public.employee_hr_document`
- 원본 SHA-256: `d928b318fe3dd81594adeea71b9844b03fb41461df0f2bcca2804fee7aea3deb`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261124220945_employment_certificates.sql

- 목적: 재직·퇴직증명서 요청과 고정 PDF. 파일명: 20261124220945_employment_certificates.sql
- 변경 대상: `public.has_app_capability`, `public.hr_certificate_setting`, `public.hr_certificate`, `public.hr_certificate_event`, `certificate_read`, `certificate_event_read`, `certificate_setting_read`, `certificate_event_immutable`, `private.guard_certificate`, `certificate_guard`, `public.request_hr_certificate`, `public.review_hr_certificate`, `public.cancel_hr_certificate`, `public.finish_hr_certificate`, `public.record_hr_certificate_download`, `public.save_hr_certificate_setting`
- 원본 SHA-256: `92ff6f662d4ff757de68efbe62ed175627339932837d1bafa9c86c644d62cf93`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261124221310_leave_holiday_calendar.sql

- 목적: 휴가 신청·승인·원장·근무일. 파일명: 20261124221310_leave_holiday_calendar.sql
- 변경 대상: `public.holiday_year`, `public.holiday_calendar`, `public.holiday_event`, `holiday_year_read`, `holiday_read`, `holiday_event_read`, `public.save_company_holiday`, `public.leave_work_dates`, `public.leave_days`, `public.leave_request`, `public.freeze_leave_calendar`, `freeze_leave_calendar`, `public.submit_leave_checked`, `public.review_leave`, `public.leave_calendar`
- 원본 SHA-256: `41cf0a21d198a2c1c175cead62656c40af4487b5c219169c52d3ce48081f9513`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261125132957_leave_sources_and_birthday.sql

- 목적: 휴가 신청·승인·원장·근무일. 파일명: 20261125132957_leave_sources_and_birthday.sql
- 변경 대상: `public.leave_account`, `public.leave_source`, `leave_source_read`, `public.leave_ledger`, `public.leave_request`, `public.leave_source_balance`, `public.leave_available`, `public.allocate_leave`, `public.leave_summary`, `public.grant_leave_source`, `public.adjust_leave`, `public.prepare_birthday_source`, `public.submit_leave_kind`, `public.submit_leave`, `public.submit_leave_benefit`, `public.review_leave`, `public.correct_leave_source`, `public.leave_sources`, `public.leave_immutable_row`, `leave_source_immutable`, `leave_ledger_immutable`
- 원본 SHA-256: `5e55f30507653c06911bfe60aa34a487fc18d5846ad3cceeaf168bfd40df6ea4`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261125133312_carryover_review.sql

- 목적: 공식 투입 근거에 따른 이월 대상 검토. 파일명: 20261125133312_carryover_review.sql
- 변경 대상: `public.leave_carryover_case`, `public.leave_carryover_evidence`, `public.leave_carryover_review_event`, `carryover_case_read`, `carryover_evidence_read`, `carryover_review_read`, `private.carryover_immutable`, `carryover_evidence_immutable`, `carryover_review_immutable`, `public.capture_carryover_evidence`, `public.review_carryover_candidate`
- 원본 SHA-256: `44d8e2b50a821770e380ba0b930de5389f2c92e5d2ad791221d152d73387e460`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261125133519_weekend_work_evidence.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261125133519_weekend_work_evidence.sql
- 변경 대상: `public.weekend_work`, `public.weekend_work_event`, `public.weekend_work_reviewer`, `weekend_work_read`, `weekend_event_read`, `public.weekend_work_immutable`, `weekend_immutable`, `weekend_event_immutable`, `public.submit_weekend_work`, `public.decide_weekend_work`
- 원본 SHA-256: `903df0259caade21463c6bd235c59ccfd37b5459cafb8884ee9bb789c56820fd`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261125235641_leave_validity_review.sql

- 목적: 휴가 신청·승인·원장·근무일. 파일명: 20261125235641_leave_validity_review.sql
- 변경 대상: `public.leave_source_validity`, `leave_validity_read`, `leave_validity_immutable`, `public.record_new_leave_validity`, `record_new_leave_validity`, `public.confirm_leave_validity`, `public.leave_check_period`, `public.leave_available`, `public.allocate_leave`, `public.grant_leave_source`, `public.leave_sources`, `public.leave_summary`, `public.leave_request`, `public.birthday_outside_window`, `public.submit_leave_kind_v2`, `public.submit_leave_kind`, `public.submit_leave_benefit_v2`, `public.review_leave`
- 원본 SHA-256: `306caf4c42dccb267161958fc45147c8f6b84dae418f7ee334418edf8e3d1665`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261126024427_expense_route_presets.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261126024427_expense_route_presets.sql
- 변경 대상: `public.expense_route_preset`, `expense_route_preset_own`, `public.save_expense_route_preset`, `public.remove_expense_attachment`, `public.reserve_expense_attachment`
- 원본 SHA-256: `355f40c39b4e4614b2b1da42c68cb5e0baf2e300b83b3013d24e8e1e934f029f`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261126030449_contract_due_dates_after_routes.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261126030449_contract_due_dates_after_routes.sql
- 변경 대상: `public.employment_contract`, `public.employment_contract_event`, `public.employment_contract_reason`, `contract_reason_read`, `contract_reason_immutable`, `public.set_contract_due_date`, `public.transition_contract_with_reason`
- 원본 SHA-256: `b7059fee88cc6c09f4f67f89d57fe1afecc7b45a06de572642c56017c37b157a`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261126045159_leave_benefit_review_apply.sql

- 목적: 휴가 신청·승인·원장·근무일. 파일명: 20261126045159_leave_benefit_review_apply.sql
- 변경 대상: `public.leave_benefit_operation`, `public.leave_benefit_reversal`, `benefit_operation_read`, `benefit_reversal_read`, `benefit_operation_immutable`, `benefit_reversal_immutable`, `public.preview_leave_benefit`, `public.apply_leave_benefit`, `public.reverse_leave_benefit`, `public.weekend_work_void`, `weekend_void_read`, `weekend_void_immutable`, `public.weekend_work_immutable`, `public.cancel_approved_weekend_work`
- 원본 SHA-256: `f3bc933a18019cbd10c3477184c5da5d0fb57431ceee038a90ee847503ec6295`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261129121938_legacy_expense_archive.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261129121938_legacy_expense_archive.sql
- 변경 대상: `public.expense_claim`, `public.expense_migration_batch`, `expense_migration_read`, `public.expense_item`, `public.guard_legacy_expense`, `expense_legacy_boundary`, `public.expense_migration_snapshot`, `public.apply_expense_migration`, `public.rollback_expense_migration`
- 원본 SHA-256: `1d6203249824e33df40834fa54af4d0aadcdd88d703b62d9c27ba71d35753ea9`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261130013859_legacy_expense_batches.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261130013859_legacy_expense_batches.sql
- 변경 대상: `public.expense_migration_batch`, `public.expense_item`, `public.guard_legacy_expense`, `public.expense_migration_snapshot`, `public.apply_expense_migration`, `public.rollback_expense_migration`, `public.expense_migration_project_event`, `public.guard_expense_mapping_event`, `expense_mapping_append_only`, `public.link_legacy_expense_project`
- 원본 SHA-256: `a1f5ef0bb89ba1ab5e7d388835264ea61de997a628805c319098f6cfc31b5a3e`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261130023630_project_career_access.sql

- 목적: 직원이 작성하는 개인 경력과 프로필. 파일명: 20261130023630_project_career_access.sql
- 변경 대상: `public.has_app_capability`, `public.app_memberships`, `public.can_read_assignment`, `public.can_read_career`, `project_read`, `public.project_catalog`, `public.own_project_catalog`
- 원본 SHA-256: `b414cd9e3d10683510ecda37ff7a663de240b1601b1e572249a6ee0a167bd2a1`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261130023712_independent_career_profiles.sql

- 목적: 직원이 작성하는 개인 경력과 프로필. 파일명: 20261130023712_independent_career_profiles.sql
- 변경 대상: `public.career`, `public.career_profile_integrity`, `career_integrity`, `public.career_profile`, `career_profile_read`, `public.valid_career_texts`, `public.save_career`, `public.save_career_batch`, `public.save_career_profile`, `public.request_career_update`, `public.confirm_career_profile`, `public.save_career_workspace`
- 원본 SHA-256: `6a4bd1a4dc1095ba4bc98f46c694456dca31dbf3559536b67d91e23c7d763673`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261130023814_project_commercial_workspace.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261130023814_project_commercial_workspace.sql
- 변경 대상: `public.project`, `public.project_contract`, `public.assignment_month`, `public.project_contract_document`, `public.project_commercial_event`, `public.project_commercial_revision`, `commercial_revision_ceo`, `public.assignment_month_integrity`, `assignment_month_integrity`, `contract_ceo`, `month_ceo`, `document_ceo`, `commercial_event_ceo`, `public.save_project_commercial`, `public.archive_project`, `public.reserve_project_document`, `public.finish_project_document`, `public.access_project_document`
- 원본 SHA-256: `9f0eafd88af517b7b9fbc5e0e33c0e8b4ba3578a8e4739b11dccc74fd0921a73`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261130024251_carryover_private_project_projection.sql

- 목적: 공식 투입 근거에 따른 이월 대상 검토. 파일명: 20261130024251_carryover_private_project_projection.sql
- 변경 대상: `public.carryover_cases`, `public.carryover_evidence`, `public.carryover_reviews`, `public.leave_benefit_operations`
- 원본 SHA-256: `9547ab0b6b3f82f3b8351d0183d65a6ae6353c80552673a76d0158c3696fdb17`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261130031901_project_document_verified_finalize.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261130031901_project_document_verified_finalize.sql
- 변경 대상: `public.finish_project_document`
- 원본 SHA-256: `b1e3ab7c4fd742ad2837cf8a76ca5b1c45deb82b693abc3dadb38ed0b553a801`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/202612010001_master_review_crud.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 202612010001_master_review_crud.sql
- 변경 대상: `public.organization`, `public.audit_log`, `public.audit_organization_responsibility`, `organization_responsibility_audit`, `public.project_contract`, `public.save_project_commercial`, `public.project`, `public.set_project_catalog_visibility`, `public.project_catalog`, `public.guard_career_project_catalog`, `career_project_catalog`, `public.expense_migration_project_event`, `expense_mapping_ceo_read`, `public.review_legacy_expense_project`
- 원본 SHA-256: `99b024ec8c52b3d37ab14d799b186c320184b9b32adb8696c726acdfb3989673`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261201131129_payroll_records.sql

- 목적: 별도 권한으로 보호되는 급여·상여·인상 기록. 파일명: 20261201131129_payroll_records.sql
- 변경 대상: `public.app_memberships`, `public.has_payroll_capability`, `public.payroll_record`, `payroll_read`, `payroll_immutable`, `public.record_payroll`
- 원본 SHA-256: `526668843a2ab54d2eff02e04913dd47961872a5f0c13ff2ad52b9f80909634e`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261201131138_retirement_certificates.sql

- 목적: 재직·퇴직증명서 요청과 고정 PDF. 파일명: 20261201131138_retirement_certificates.sql
- 변경 대상: `public.hr_certificate`, `public.request_retirement_certificate`, `public.review_hr_certificate`
- 원본 SHA-256: `604bc317d45495e5b3d3f0a6a8403a5c250d3e0640ce07622cf7832c2b2aacb8`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261202031854_expense_set_project_money.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261202031854_expense_set_project_money.sql
- 변경 대상: `public.expense_claim`, `public.expense_item`, `public.expense_project_options`, `public.save_expense_items`, `public.save_expense_set`, `public.expense_assignment_status`, `public.project_contract`, `public.assignment_month`, `public.save_project_commercial`
- 원본 SHA-256: `3727fc33aea0039dedfe7486e6b03c7c8ec27c88b9ea61eacb8a85accb199d60`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.

### supabase/migrations/20261202100419_owner_policy_completion.sql

- 목적: 원본 보존과 데이터 이관 후보 검토. 파일명: 20261202100419_owner_policy_completion.sql
- 변경 대상: `public.has_payroll_capability`, `public.update_employee_placement`, `public.save_project_commercial`, `public.career_entries`, `public.career_profile`, `public.career`, `public.save_career`, `public.save_career_profile`, `public.archive_own_career`, `public.confirm_career_profile`
- 원본 SHA-256: `e3267e5465a8a5d591e875dec22ab3cfe7bd8a1e6f6348cee4eff6727b2a2eea`
- 적용 순서: 파일명 오름차순. 기존 파일은 재작성하지 않으며 실제 적용은 승인 후 수행. 관련 권한/정책은 [DATA_MODEL](DATA_MODEL.md), [PERMISSIONS](PERMISSIONS.md) 참조.
