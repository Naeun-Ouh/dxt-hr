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
