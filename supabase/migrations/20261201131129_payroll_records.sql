-- Issue #67: 확인된 급여 기록만 보관한다. 실제 지급/세금 계산/권한 부여는 수행하지 않는다.
begin;
alter table public.app_memberships drop constraint app_memberships_capabilities_check;
alter table public.app_memberships add constraint app_memberships_capabilities_check check (
 array_position(capabilities,null) is null and capabilities <@ array['PRIVATE_HR_ACCESS','WINDOWS_KEY_REVEAL','ACCOUNT_PASSWORD_REVEAL','CAREER_PROFILE_READ','CAREER_PROFILE_EXPORT','CAREER_PROFILE_MANAGE','PAYROLL_READ','PAYROLL_MANAGE']::text[]);
-- 대표자라도 별도 지정 없이는 급여를 읽지 못한다. 기존 HR Private와 독립된 경계다.
create function public.has_payroll_capability(requested text) returns boolean
language sql stable security definer set search_path='' as $$
 select requested in ('PAYROLL_READ','PAYROLL_MANAGE') and public.has_app_capability('EMPLOYEE_ACCESS') and exists(
 select 1 from public.app_memberships m where m.user_id=auth.uid() and m.status='ACTIVE'
 and m.roles && array['ADMIN','CEO']::text[] and m.capabilities @> array['PAYROLL_READ',requested]);
$$;
create table public.payroll_record (
 id uuid primary key, employee_id uuid not null references public.employee(id),
 period date not null check(extract(day from period)=1),
 kind text not null check(kind in('PAYROLL','BONUS','INCENTIVE','SALARY_CHANGE')),
 source_reference text not null check(length(btrim(source_reference)) between 1 and 100),
 status text not null check(status in('REVIEW','VERIFIED','VOID')),
 included_in uuid references public.payroll_record(id),
 supersedes uuid unique references public.payroll_record(id),
 encrypted_payload text not null check(length(encrypted_payload) between 50 and 20000 and encrypted_payload ~ '^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$'),
 created_at timestamptz not null default now(), actor_id uuid not null references auth.users(id)
);
-- 같은 원본과 월 급여의 중복 등록을 막는다. 정정은 기존 행을 보존한 새 행으로 기록한다.
create unique index payroll_source_root on public.payroll_record(employee_id,period,kind,source_reference) where supersedes is null;
create unique index payroll_month_root on public.payroll_record(employee_id,period) where kind='PAYROLL' and supersedes is null;
create index payroll_period on public.payroll_record(period,employee_id);
alter table public.payroll_record enable row level security;
create policy payroll_read on public.payroll_record for select to authenticated using(public.has_payroll_capability('PAYROLL_READ'));
revoke all on public.payroll_record from public,anon,authenticated;
grant select on public.payroll_record to authenticated;
create trigger payroll_immutable before update or delete on public.payroll_record for each row execute function public.contract_immutable();
-- 입력은 암호화된 금액/근거와 기존 직원·기간이다. 수정 충돌과 재전송을 한 트랜잭션에서 판정한다.
create function public.record_payroll(p_id uuid,p_employee uuid,p_period date,p_kind text,p_reference text,p_status text,p_included uuid,p_previous uuid,p_ciphertext text) returns uuid
language plpgsql security definer set search_path='' as $$
declare old public.payroll_record; existing public.payroll_record; parent public.payroll_record;
begin
 if not public.has_payroll_capability('PAYROLL_MANAGE') then raise exception 'FORBIDDEN' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('payroll:'||p_employee::text||':'||p_period::text,0));
 select * into existing from public.payroll_record where id=p_id;
 if found then
  if existing.employee_id=p_employee and existing.period=p_period and existing.kind=p_kind and existing.source_reference=p_reference and existing.status=p_status and existing.included_in is not distinct from p_included and existing.supersedes is not distinct from p_previous and existing.encrypted_payload=p_ciphertext then return p_id;end if;
  raise exception 'REPLAY_CONFLICT' using errcode='40001';
 end if;
 if p_previous is not null then
  select * into old from public.payroll_record where id=p_previous for update;
  if not found or old.employee_id<>p_employee or old.period<>p_period or old.kind<>p_kind or old.source_reference<>p_reference or exists(select 1 from public.payroll_record where supersedes=p_previous) then raise exception 'STALE_RECORD' using errcode='40001';end if;
 elsif p_status='VOID' then raise exception 'REVISION_REQUIRED';end if;
 if p_included is not null then
  select * into parent from public.payroll_record where id=p_included;
  if not found or p_kind not in('BONUS','INCENTIVE') or parent.kind<>'PAYROLL' or parent.employee_id<>p_employee or parent.period<>p_period then raise exception 'INVALID_PAYROLL_LINK';end if;
 end if;
 insert into public.payroll_record(id,employee_id,period,kind,source_reference,status,included_in,supersedes,encrypted_payload,actor_id)
 values(p_id,p_employee,p_period,p_kind,btrim(p_reference),p_status,p_included,p_previous,p_ciphertext,auth.uid());
 -- 감사 로그에는 금액, 급여 사유, 암호문을 복사하지 않는다.
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'RECORD','payroll_record',p_id);
 return p_id;
end $$;
revoke all on function public.has_payroll_capability(text),public.record_payroll(uuid,uuid,date,text,text,text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.has_payroll_capability(text),public.record_payroll(uuid,uuid,date,text,text,text,uuid,uuid,text) to authenticated;
commit;
