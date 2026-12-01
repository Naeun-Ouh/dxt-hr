-- [최종 사용자 리뷰 안내]
-- 파일 목적·업무: preflight-leave-sources.sql의 실행·검증.
-- 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
-- 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
-- 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
-- 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
-- 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
-- 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
-- [업무 안내 · Issue #67]
-- 휴가 신청·승인·원장·근무일: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
-- 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
-- READ ONLY. Run against the deployed basic-leave schema BEFORE source migration.
-- Fails closed; it neither repairs data nor assumes the monetary opening balance.
begin read only;
do $$ begin
 if not exists(select 1 from pg_constraint where conrelid='public.leave_ledger'::regclass and conname='leave_ledger_request_id_event_type_key' and contype='u' and pg_get_constraintdef(oid)='UNIQUE (request_id, event_type)')
 or not exists(select 1 from pg_constraint where conrelid='public.leave_account'::regclass and conname='leave_account_bucket_check' and contype='c')
 or exists(select 1 from public.leave_ledger r left join public.leave_ledger d on d.request_id=r.request_id and d.event_type='DEDUCTION' where r.event_type='REVERSAL' and (d.id is null or (r.employee_id,r.year,r.bucket,r.amount_delta) is distinct from (d.employee_id,d.year,d.bucket,-d.amount_delta)))
 or exists(select 1 from public.leave_ledger l left join public.leave_account a on (a.employee_id,a.year,a.bucket)=(l.employee_id,l.year,l.bucket) where a.employee_id is null)
 or exists(select 1 from public.leave_ledger where bucket<>'ANNUAL')
 then raise exception 'LEAVE_SOURCE_PREFLIGHT_FAILED';end if;
end $$;
select 'PASS: expected basic leave constraints and reversal links; balances remain unverified' as result;
rollback;
