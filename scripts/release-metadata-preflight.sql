-- [최종 사용자 리뷰 안내]
-- 파일 목적·업무: release-metadata-preflight.sql의 실행·검증.
-- 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
-- 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
-- 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
-- 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
-- 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
-- 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
-- [업무 안내 · Issue #67]
-- 애플리케이션 실행과 통합 검증: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
-- 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
-- Read-only metadata inventory. No employee rows, object paths, keys or Auth tokens.
-- Run on the explicitly selected staging project; compare with the reviewed app SHA.
-- This is not user-session RLS acceptance, migration authorization or a release PASS.
begin read only;
select jsonb_build_object(
  'migrations', (select jsonb_agg(jsonb_build_object('version',version,'name',name) order by version)
    from supabase_migrations.schema_migrations),
  'public_tables_without_rls', (select coalesce(jsonb_agg(c.relname order by c.relname),'[]'::jsonb)
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r' and not c.relrowsecurity),
  'private_buckets', (select jsonb_agg(jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit) order by id)
    from storage.buckets where id in ('company-seals','employee-hr-documents','employment-contracts',
      'expense-evidence','hr-certificates','resignation-letters')),
  'automatic_mail_privileges', (select jsonb_agg(jsonb_build_object('function',p.proname,
      'authenticated_execute',has_function_privilege('authenticated',p.oid,'execute'),
      'service_role_execute',has_function_privilege('service_role',p.oid,'execute')) order by p.proname)
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
      and p.proname in ('enqueue_company_mail','claim_company_mail'))
) as release_metadata;
rollback;
