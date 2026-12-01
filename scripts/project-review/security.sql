-- [최종 사용자 리뷰 안내]
-- 파일 목적·업무: security.sql의 실행·검증.
-- 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
-- 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
-- 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
-- 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
-- 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
-- 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
-- [업무 안내 · Issue #67]
-- 애플리케이션 실행과 통합 검증: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
-- 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
\set ON_ERROR_STOP on
-- Synthetic-only transaction, independent of hosted Auth/Storage and production data.
begin;
create function pg_temp.check_true(v boolean,label text) returns void language plpgsql as $$begin
 if v is distinct from true then raise exception 'FAILED: %',label;end if;end$$;
create function pg_temp.denied(q text) returns void language plpgsql as $$begin
 begin execute q;exception when insufficient_privilege then return;end;
 raise exception 'Expected 42501: %',q;end$$;
insert into auth.users(id) select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid from generate_series(1,7) n;
insert into app_memberships(user_id,display_name,status,roles)
select id,'Synthetic '||n,case when n=7 then 'INACTIVE' else 'ACTIVE' end,array[(array['EMPLOYEE','ADMIN','CEO','TEAM_LEADER','EXPENSE_ADMIN','IT_ADMIN','EMPLOYEE'])[n]]
from (select id,row_number() over(order by id)::int n from auth.users) u;
insert into employee(id,name,company_email,title,hire_date,auth_user_id)
select id,'Synthetic '||id,id||'@example.test','Synthetic','2025-01-01',id from auth.users;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
select save_project('30000000-0000-4000-8000-000000000001','{"customer_name":"Synthetic private customer","name":"Synthetic project","start_date":"2026-01-01","current_end_date":"2027-12-31","pm_employee_id":"00000000-0000-4000-8000-000000000001","work_location":"Synthetic","status":"ACTIVE"}',0);
select save_assignment('40000000-0000-4000-8000-000000000001','{"project_id":"30000000-0000-4000-8000-000000000001","employee_id":"00000000-0000-4000-8000-000000000001","start_date":"2026-01-01","end_date":"2027-12-31","role":"Synthetic","status":"ACTIVE"}',0);
select save_project_commercial('30000000-0000-4000-8000-000000000001','[{"id":"60000000-0000-4000-8000-000000000001","version":0,"title":"Synthetic","amount":null,"currency":null,"vat":"UNKNOWN","verification":"UNKNOWN"}]','[]');
select reserve_project_document('70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001','synthetic.pdf','application/pdf',12,repeat('a',64));
select pg_temp.denied($q$select finish_project_document('70000000-0000-4000-8000-000000000001',repeat('a',64),12,'application/pdf')$q$);
reset role;
select pg_temp.check_true(to_regprocedure('finish_project_document(uuid)') is null,'old finalize removed');
select pg_temp.check_true(not has_function_privilege('anon','finish_project_document(uuid,text,integer,text)','execute'),'anon finalize denied');
insert into storage.objects(bucket_id,name,metadata) values('project-contract-documents','60000000-0000-4000-8000-000000000001/70000000-0000-4000-8000-000000000001','{"size":12,"mimetype":"application/pdf"}');
set local role service_role;
do $$begin
 begin perform finish_project_document('70000000-0000-4000-8000-000000000001',repeat('b',64),12,'application/pdf');raise exception 'Hash mismatch accepted';exception when check_violation then null;end;
end$$;
select finish_project_document('70000000-0000-4000-8000-000000000001',repeat('a',64),12,'application/pdf');
select finish_project_document('70000000-0000-4000-8000-000000000001',repeat('a',64),12,'application/pdf');
reset role;
select pg_temp.check_true((select count(*)=1 and bool_and(actor_id='00000000-0000-4000-8000-000000000003') from project_commercial_event where action='DOCUMENT_READY'),'single attributed ready event');
-- Membership inactive even with an ACTIVE linked employee; then inactive employee.
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000007',true);
select pg_temp.check_true(current_employee_id() is null,'inactive membership');
do $$declare q text;begin foreach q in array array[
 'select save_career(gen_random_uuid(),''{}'',0)',
 'select save_career_batch(''[]'')',
 'select save_career_profile(''{}'',0)',
 'select save_career_workspace(null,0,null)',
 'select confirm_career_profile(1)'
] loop perform pg_temp.denied(q);end loop;end$$;
reset role;
update employee set employment_status='INACTIVE' where id='00000000-0000-4000-8000-000000000007';
update app_memberships set status='ACTIVE' where user_id='00000000-0000-4000-8000-000000000007';
set local role authenticated;
select pg_temp.check_true(current_employee_id() is null,'inactive employee');
select pg_temp.denied('select save_career_workspace(null,0,null)');
-- Every non-CEO role cannot mutate/read official project or assignments.
do $$declare n int;begin foreach n in array array[1,2,4,5,6,7] loop
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-'||lpad(n::text,12,'0'),true);
 perform pg_temp.check_true((select count(*)=0 from project),'project RLS');
 perform pg_temp.check_true((select count(*)=0 from project_assignment),'assignment RLS');
 perform pg_temp.denied('select save_project(gen_random_uuid(),''{}'',0)');
 perform pg_temp.denied('select save_assignment(gen_random_uuid(),''{}'',0)');
 perform pg_temp.denied($q$select delete_project_record('project','30000000-0000-4000-8000-000000000001',1)$q$);
 perform pg_temp.denied($q$select delete_project_record('assignment','40000000-0000-4000-8000-000000000001',1)$q$);
end loop;end$$;
reset role;
create or replace function public.leave_today() returns date language sql stable as $$select date '2026-11-30'$$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select capture_carryover_evidence('00000000-0000-4000-8000-000000000001',2026,'MANUAL_RECONCILIATION','Synthetic private evidence','2027-02-20',0,true);
select pg_temp.check_true((select count(*)=0 from leave_carryover_evidence),'admin raw evidence denied');
select pg_temp.check_true((select count(*)=1 and bool_and(project_end is null) from carryover_cases(true)),'admin redacted cases');
select pg_temp.check_true((select bool_and(snapshot='{"as_of":"2026-11-30"}'::jsonb) from carryover_evidence()),'admin redacted evidence');
do $$declare n int;begin foreach n in array array[1,4,5,6,7] loop
 perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-'||lpad(n::text,12,'0'),true);
 perform pg_temp.denied('select * from carryover_cases(true)');
 perform pg_temp.denied('select * from carryover_evidence()');
 perform pg_temp.denied('select * from carryover_reviews()');
 perform pg_temp.denied('select * from leave_benefit_operations()');
end loop;end$$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select pg_temp.check_true((select count(*)=1 and bool_and(project_end is null) from carryover_cases()),'employee scoped redaction');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
select pg_temp.check_true((select count(*)=1 from leave_carryover_evidence),'CEO original evidence');
reset role;
rollback;
\echo PASS: project finalize, inactive career, project mutations/RLS, leave evidence projections
