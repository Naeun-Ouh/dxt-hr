-- Issue #67: 기존 증명서/PDF/직인을 재사용한다. 퇴사 계정은 다시 활성화하지 않는다.
begin;
alter table public.hr_certificate add column certificate_type text not null default 'EMPLOYMENT' check(certificate_type in('EMPLOYMENT','RETIREMENT'));
-- 관리자만 기존 퇴사 직원을 선택한다. 퇴사일은 원본 확인된 기존 offboarding에서 읽는다.
create function public.request_retirement_certificate(p_id uuid,p_employee uuid,p_purpose text,p_note text) returns uuid language plpgsql security definer set search_path='' as $$
declare e public.employee;c public.hr_certificate;d date;
begin
 if not public.has_app_capability('HR_CERTIFICATE_MANAGE') then raise exception 'FORBIDDEN' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 select * into c from public.hr_certificate where id=p_id;
 if found then
  if c.employee_id=p_employee and c.certificate_type='RETIREMENT' and c.purpose=btrim(p_purpose) and c.note=coalesce(p_note,'') then return p_id;end if;
  raise exception 'CONFLICT';
 end if;
 select * into e from public.employee where id=p_employee for share;
 select resignation_date into d from public.operation_case where employee_id=p_employee and kind='offboarding' for share;
 if e.id is null or e.employment_status<>'INACTIVE' or d is null or d<e.hire_date or d>(now() at time zone 'Asia/Seoul')::date then raise exception 'RETIREMENT_NOT_VERIFIED';end if;
 insert into public.hr_certificate(id,employee_id,certificate_type,purpose,note) values(p_id,p_employee,'RETIREMENT',btrim(p_purpose),coalesce(p_note,''));
 insert into public.hr_certificate_event(certificate_id,action,actor_id) values(p_id,'REQUESTED',auth.uid());return p_id;
end $$;
create or replace function public.review_hr_certificate(p_id uuid,p_action text,p_reason text default '') returns void language plpgsql security definer set search_path='' as $$
declare c public.hr_certificate;e public.employee;s public.company_seal;settings public.hr_certificate_setting;dept text;exit_date date;
begin
 if not public.has_app_capability('HR_CERTIFICATE_MANAGE') then raise exception 'FORBIDDEN' using errcode='42501';end if;
 select * into c from public.hr_certificate where id=p_id for update;
 if not found or p_action not in('APPROVED','REJECTED') then raise exception 'INVALID_REQUEST';end if;
 if c.status=p_action or (p_action='APPROVED' and c.status='ISSUED') then return;end if;
 if c.status<>'REQUESTED' then raise exception 'INVALID_STATE';end if;
 if p_action='REJECTED' then
  update public.hr_certificate set status=p_action,reviewed_at=now(),reviewed_by=auth.uid(),rejection_reason=nullif(btrim(p_reason),'') where id=p_id;
 else
  select * into e from public.employee where id=c.employee_id for share;
  if c.certificate_type='RETIREMENT' then
   select resignation_date into exit_date from public.operation_case where employee_id=e.id and kind='offboarding' for share;
   if e.employment_status<>'INACTIVE' or exit_date is null or exit_date<e.hire_date or exit_date>(now() at time zone 'Asia/Seoul')::date then raise exception 'RETIREMENT_NOT_VERIFIED';end if;
  elsif e.employment_status<>'ACTIVE' or e.hire_date>(now() at time zone 'Asia/Seoul')::date then raise exception 'NOT_EMPLOYED';end if;
  perform pg_advisory_xact_lock(782431,1);
  select * into s from public.company_seal where active and ready;
  if not found then raise exception 'ACTIVE_SEAL_REQUIRED';end if;
  select name into dept from public.organization where id=e.department_id;
  select * into settings from public.hr_certificate_setting where singleton;
  update public.hr_certificate set status=p_action,reviewed_at=now(),reviewed_by=auth.uid(),seal_id=s.id,
   snapshot=jsonb_build_object('certificate_type',c.certificate_type,'resignation_date',exit_date,'name',e.name,'department',coalesce(dept,''),'title',e.title,'hire_date',e.hire_date,'employment_status',e.employment_status,
   'company_name',s.company_name,'representative_name',s.representative_name,'address',settings.address,'registration_number',settings.registration_number,'issue_date',(now() at time zone 'Asia/Seoul')::date)
   where id=p_id;
 end if;
 insert into public.hr_certificate_event(certificate_id,action,actor_id) values(p_id,p_action,auth.uid());
end $$;

revoke all on function public.request_retirement_certificate(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.request_retirement_certificate(uuid,uuid,text,text) to authenticated;
commit;
