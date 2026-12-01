-- [최종 사용자 리뷰 안내]
-- 파일 목적·업무: bootstrap.sql의 실행·검증.
-- 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
-- 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
-- 데이터 연결: 참조 모듈 127.0.0.1, DXT_DISPOSABLE_LEAVE_RACE_DATABASE.
-- 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
-- 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
-- 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
-- [업무 안내 · Issue #67]
-- 애플리케이션 실행과 통합 검증: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
-- 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
\set ON_ERROR_STOP on
-- ONLY a fresh local disposable database explicitly marked by its operator.
do $$begin
 if current_database() !~ '^dxt_leave_race_[a-z0-9_]{1,40}$'
 or inet_server_addr() is distinct from '127.0.0.1'::inet
 or shobj_description((select oid from pg_database where datname=current_database()),'pg_database') is distinct from 'DXT_DISPOSABLE_LEAVE_RACE_DATABASE'
 or to_regnamespace('auth') is not null or to_regclass('public.employee') is not null
 then raise exception 'REFUSED: fresh marked loopback-only disposable database required';end if;
end $$;
-- Minimal local provider adapters, matching existing PGlite fixtures, not hosted Auth/Storage.
do $$begin
 if not exists(select 1 from pg_roles where rolname='anon') then create role anon;end if;
 if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated;end if;
 if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role;end if;
end $$;
create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,metadata jsonb,unique(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select,insert,update,delete on storage.objects to authenticated;
create function auth.jwt() returns jsonb language sql as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create table auth.identities(user_id uuid references auth.users(id),provider text);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id));
\ir ../../supabase/migrations/202609300001_foundation.sql
\ir ../../supabase/migrations/202609300002_employees.sql
\ir ../../supabase/migrations/202609300003_employee_roles.sql
\ir ../../supabase/migrations/202609300004_projects.sql
\ir ../../supabase/migrations/202609300005_team_career_read.sql
\ir ../../supabase/migrations/202610010006_expenses.sql
\ir ../../supabase/migrations/202610010007_assets.sql
\ir ../../supabase/migrations/202610010008_operations.sql
\ir ../../supabase/migrations/202610040009_verified_ceo_mail.sql
\ir ../../supabase/migrations/202610040010_verified_mail_recipients.sql
\ir ../../supabase/migrations/202610060011_defer_automatic_mail.sql
\ir ../../supabase/migrations/202610060012_basic_leave.sql
\ir ../../supabase/migrations/20261118114126_employment_contracts.sql
\ir ../../supabase/migrations/20261119104141_contract_signature_evidence.sql
\ir ../../supabase/migrations/20261120030704_company_seals.sql
\ir ../../supabase/migrations/20261120122253_asset_transfers.sql
\ir ../../supabase/migrations/20261120124228_expense_grid_workspace.sql
\ir ../../supabase/migrations/20261120135814_restore_expense_payment_edit_window.sql
\ir ../../supabase/migrations/20261123141334_expense_monthly_attachments.sql
\ir ../../supabase/migrations/20261124125833_expense_payment_cards.sql
\ir ../../supabase/migrations/20261124134708_employee_hr_documents.sql
\ir ../../supabase/migrations/20261124220933_hr_document_v1_transport_limit.sql
\ir ../../supabase/migrations/20261124220945_employment_certificates.sql
\ir ../../supabase/migrations/20261124221310_leave_holiday_calendar.sql
\ir ../../supabase/migrations/20261125132957_leave_sources_and_birthday.sql
\ir ../../supabase/migrations/20261125133312_carryover_review.sql
\ir ../../supabase/migrations/20261125133519_weekend_work_evidence.sql
\ir ../../supabase/migrations/20261125235641_leave_validity_review.sql
\ir ../../supabase/migrations/20261126024427_expense_route_presets.sql
\ir ../../supabase/migrations/20261126030449_contract_due_dates_after_routes.sql
\ir ../../supabase/migrations/20261126045159_leave_benefit_review_apply.sql
\ir ../../supabase/migrations/20261129121938_legacy_expense_archive.sql
\ir ../../supabase/migrations/20261130013859_legacy_expense_batches.sql
\ir ../../supabase/migrations/20261130023630_project_career_access.sql
\ir ../../supabase/migrations/20261130023712_independent_career_profiles.sql
\ir ../../supabase/migrations/20261130023814_project_commercial_workspace.sql
\ir ../../supabase/migrations/20261130024251_carryover_private_project_projection.sql
\ir ../../supabase/migrations/20261130031901_project_document_verified_finalize.sql
