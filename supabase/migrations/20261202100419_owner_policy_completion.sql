-- Issue #67 확정 정책: 기존 Master·암호화·RLS·감사 이력을 재사용한다.
-- 운영 적용/이관/계정 권한 부여는 수행하지 않는다. 신규 테이블 없음.
begin;
create or replace function public.has_payroll_capability(requested text) returns boolean
language sql stable security definer set search_path='' as $$
 select requested in ('PAYROLL_READ','PAYROLL_MANAGE') and public.has_app_capability('EMPLOYEE_ACCESS')
 and exists(select 1 from public.app_memberships where user_id=auth.uid() and status='ACTIVE' and 'CEO'=any(roles));
$$;
-- 직책은 표시용 Master 값이며 실제 계정 역할/권한을 변경하지 않는다.
create function public.update_employee_placement(p_id uuid,p_version int,p_title text,p_department uuid) returns void
language plpgsql security definer set search_path='' as $$
declare old public.employee;begin
 if not public.has_app_capability('EMPLOYEE_MANAGE') then raise insufficient_privilege;end if;
 select * into old from public.employee where id=p_id and version=p_version for update;
 if not found then raise serialization_failure;end if;
 if p_title is null or (p_title not in ('매니저','팀장','본부장') and p_title is distinct from old.title) then raise check_violation;end if;
 update public.employee set title=p_title,department_id=p_department,version=version+1,updated_at=now() where id=p_id;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'PLACEMENT_UPDATE','employee',p_id);
end;$$;
revoke all on function public.update_employee_placement(uuid,int,text,uuid) from public,anon;
grant execute on function public.update_employee_placement(uuid,int,text,uuid) to authenticated;
create or replace function public.save_project_commercial(p_project uuid,p_contracts jsonb,p_months jsonb) returns void language plpgsql security definer set search_path='' as $$
declare r jsonb; rid uuid; ver integer; aid uuid; m date;
begin
 if not public.has_app_capability('PROJECT_MANAGE') then raise insufficient_privilege; end if;
 perform 1 from public.project where id=p_project and archived_at is null for update;
 if not found then raise check_violation using message='Project unavailable or archived'; end if;
 if jsonb_typeof(p_contracts) is distinct from 'array' or jsonb_typeof(p_months) is distinct from 'array' or jsonb_array_length(p_contracts)>200 or jsonb_array_length(p_months)>500 then raise invalid_parameter_value; end if;
 if exists(select 1 from jsonb_array_elements(p_contracts) x group by x->>'id' having count(*)>1) or exists(select 1 from jsonb_array_elements(p_months) x group by x->>'id' having count(*)>1) then raise check_violation; end if;
 for r in select value from jsonb_array_elements(p_contracts) loop
  rid:=(r->>'id')::uuid; ver:=(r->>'version')::integer;
  if ver is null or ver<0 then raise invalid_parameter_value; end if;
  if ver=0 then
   if nullif(r->>'amount','') is not null and ((r->>'amount') !~ '^(0|[1-9][0-9]{0,11})$' or r->>'currency' is distinct from 'KRW' or coalesce(r->>'vat','UNKNOWN') not in ('INCLUDED','EXCLUDED','EXEMPT')) then raise check_violation;end if;
   insert into public.project_contract(id,project_id,title,contract_date,amount,currency,vat,verification,reference,start_date,end_date) values(rid,p_project,r->>'title',nullif(r->>'contract_date','')::date,nullif(r->>'amount','')::numeric,nullif(r->>'currency',''),r->>'vat',r->>'verification',nullif(r->>'reference',''),nullif(r->>'start_date','')::date,nullif(r->>'end_date','')::date);
  else
   -- 기존 소수/통화는 변경 없이 보존. 빈 계약을 먼저 저장한 뒤 소수 금액으로 우회 입력할 수 없다.
   if nullif(r->>'amount','') is not null and exists(select 1 from public.project_contract where id=rid and project_id=p_project and (amount is distinct from nullif(r->>'amount','')::numeric or currency is distinct from nullif(r->>'currency',''))) and ((r->>'amount') !~ '^(0|[1-9][0-9]{0,11})$' or r->>'currency' is distinct from 'KRW' or coalesce(r->>'vat','UNKNOWN') not in ('INCLUDED','EXCLUDED','EXEMPT')) then raise check_violation;end if;
   update public.project_contract set title=r->>'title',contract_date=nullif(r->>'contract_date','')::date,amount=nullif(r->>'amount','')::numeric,currency=nullif(r->>'currency',''),vat=r->>'vat',verification=r->>'verification',reference=nullif(r->>'reference',''),start_date=case when r ? 'start_date' then nullif(r->>'start_date','')::date else start_date end,end_date=case when r ? 'end_date' then nullif(r->>'end_date','')::date else end_date end,version=version+1,updated_at=now() where id=rid and project_id=p_project and version=ver;
   if not found then raise serialization_failure; end if;
  end if;
  insert into public.project_commercial_revision(project_id,entity_id,kind,version,snapshot,actor_id) select p_project,id,'CONTRACT',version,to_jsonb(c),auth.uid() from public.project_contract c where id=rid;
  insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(p_project,rid,'CONTRACT_SAVE',auth.uid());
 end loop;
 for r in select value from jsonb_array_elements(p_months) loop
  rid:=(r->>'id')::uuid; ver:=(r->>'version')::integer; aid:=(r->>'assignment_id')::uuid; m:=(r->>'month')::date;
  if ver is null or ver<0 then raise invalid_parameter_value; end if;
  perform 1 from public.project_assignment where id=aid and project_id=p_project and start_date<(m+interval '1 month') and end_date>=m for update;
  if not found then raise check_violation using message='Month must overlap assignment'; end if;
  if ver=0 then
   insert into public.assignment_month(id,assignment_id,month,mm,amount,currency,vat,reference) values(rid,aid,m,nullif(r->>'mm',''),nullif(r->>'amount','')::numeric,nullif(r->>'currency',''),r->>'vat',nullif(r->>'reference',''));
  else
   update public.assignment_month set mm=nullif(r->>'mm',''),amount=nullif(r->>'amount','')::numeric,currency=nullif(r->>'currency',''),vat=r->>'vat',reference=nullif(r->>'reference',''),version=version+1,updated_at=now() where id=rid and assignment_id=aid and month=m and version=ver;
   if not found then raise serialization_failure; end if;
  end if;
  insert into public.project_commercial_revision(project_id,entity_id,kind,version,snapshot,actor_id) select p_project,id,'MONTH',version,to_jsonb(saved_month),auth.uid() from public.assignment_month saved_month where id=rid;
  insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(p_project,rid,'MONTH_SAVE',auth.uid());
 end loop;
end; $$;


-- 기존 프로필 문자열은 name에 그대로 보존하며 과거 PPTX 자료는 추가하지 않는다.
create function public.career_entries(v jsonb) returns jsonb language plpgsql immutable set search_path='' as $$
declare e jsonb; result jsonb:='[]'; k text;begin
 if jsonb_typeof(v) is distinct from 'array' or jsonb_array_length(v)>50 then raise check_violation;end if;
 for e in select value from jsonb_array_elements(v) loop
  if jsonb_typeof(e)='string' then e:=jsonb_build_object('name',e#>>'{}');end if;
  if jsonb_typeof(e) is distinct from 'object' or exists(select 1 from jsonb_object_keys(e) x where x not in ('name','detail','start','end','level')) or length(trim(coalesce(e->>'name',''))) not between 1 and 500 then raise check_violation;end if;
  for k in select jsonb_object_keys(e) loop
   if jsonb_typeof(e->k) is distinct from 'string' or length(e->>k)>500 then raise check_violation;end if;
  end loop;
  foreach k in array array['start','end'] loop
   if coalesce(e->>k,'')<>'' and (e->>k !~ '^[1-9][0-9]{3}-(0[1-9]|1[0-2])$' or e->>k<'1900-01') then raise check_violation;end if;
  end loop;
  if coalesce(e->>'start','')<>'' and coalesce(e->>'end','')<>'' and e->>'end'<e->>'start' then raise check_violation;end if;
  result:=result||jsonb_build_array(e);
 end loop;return result;
end;$$;
-- 첫 IT 시작일과 최초 근무는 구분한다. 이전 회사의 근무월을 IT 시작일로 추정하지 않는다.
alter table public.career_profile drop constraint career_profile_check;
alter table public.career_profile alter column education drop default,alter column prior_employment drop default,alter column certificates drop default;
alter table public.career_profile alter column education type jsonb using public.career_entries(to_jsonb(education)),alter column prior_employment type jsonb using public.career_entries(to_jsonb(prior_employment)),alter column certificates type jsonb using public.career_entries(to_jsonb(certificates));
alter table public.career_profile alter column education set default '[]',alter column prior_employment set default '[]',alter column certificates set default '[]',add column first_it_precision text not null default 'DAY' check(first_it_precision in ('DAY','MONTH'));
alter table public.career_profile add check(education=public.career_entries(education) and prior_employment=public.career_entries(prior_employment) and certificates=public.career_entries(certificates) and public.valid_career_texts(role_tags) and public.valid_career_texts(skill_tags)),add check(first_it_precision<>'MONTH' or first_it_start is null or extract(day from first_it_start)=1);
alter table public.career add column date_precision text not null default 'DAY' check(date_precision in ('DAY','MONTH')),add column archived_at timestamptz,add column customer_name text not null default '' check(length(customer_name)<=200);
alter table public.career add check(date_precision<>'MONTH' or (extract(day from start_date)=1 and (end_date is null or extract(day from end_date)=1)));
create or replace function public.save_career(p_id uuid,p_values jsonb,p_expected_version int) returns uuid language plpgsql security definer set search_path='' as $$
declare self uuid:=public.current_employee_id();begin
 if self is null then raise insufficient_privilege;end if;
 if p_expected_version is null or p_expected_version<0 or jsonb_typeof(p_values) is distinct from 'object' or exists(select 1 from jsonb_object_keys(p_values) k where k not in ('project_id','prior_project_name','start_date','end_date','source_kind','job_function','role','responsibilities','skills','date_precision','customer_name')) then raise check_violation;end if;
 if jsonb_typeof(p_values->'skills') is distinct from 'array' then raise check_violation;end if;
 -- Serialize profile confirmation with every career edit; confirmation covers a coherent snapshot.
 insert into public.career_profile(employee_id) values(self) on conflict do nothing;
 perform 1 from public.career_profile where employee_id=self for update;
 if p_expected_version=0 then
 insert into public.career(id,employee_id,project_id,prior_project_name,start_date,end_date,source_kind,job_function,role,responsibilities,skills,needs_review,date_precision,customer_name)
 values(p_id,self,nullif(p_values->>'project_id','')::uuid,coalesce(p_values->>'prior_project_name',''),nullif(p_values->>'start_date','')::date,nullif(p_values->>'end_date','')::date,p_values->>'source_kind',coalesce(p_values->>'job_function',''),coalesce(p_values->>'role',''),coalesce(p_values->>'responsibilities',''),array(select jsonb_array_elements_text(p_values->'skills')),false,coalesce(p_values->>'date_precision','DAY'),coalesce(p_values->>'customer_name',''));
 else
 update public.career set project_id=nullif(p_values->>'project_id','')::uuid,prior_project_name=coalesce(p_values->>'prior_project_name',''),start_date=nullif(p_values->>'start_date','')::date,end_date=nullif(p_values->>'end_date','')::date,source_kind=p_values->>'source_kind',job_function=coalesce(p_values->>'job_function',''),role=coalesce(p_values->>'role',''),responsibilities=coalesce(p_values->>'responsibilities',''),skills=array(select jsonb_array_elements_text(p_values->'skills')),needs_review=false,date_precision=coalesce(p_values->>'date_precision',date_precision),customer_name=coalesce(p_values->>'customer_name',customer_name),version=version+1,updated_at=now() where id=p_id and employee_id=self and version=p_expected_version and archived_at is null;
 if not found then raise serialization_failure;end if;
 end if;
 update public.career_profile set confirmed_at=null,updated_at=now(),version=version+1 where employee_id=self;
 return p_id;
end;$$;
create or replace function public.save_career_profile(p_values jsonb,p_expected_version int) returns void language plpgsql security definer set search_path='' as $$
declare self uuid:=public.current_employee_id();begin
 if self is null then raise insufficient_privilege;end if;
 if p_expected_version is null or p_expected_version<0 or jsonb_typeof(p_values) is distinct from 'object' or exists(select 1 from jsonb_object_keys(p_values) k where k not in ('first_it_start','education','prior_employment','certificates','role_tags','skill_tags','first_it_precision')) then raise check_violation;end if;
 if exists(select 1 from unnest(array['education','prior_employment','certificates','role_tags','skill_tags']) k where jsonb_typeof(p_values->k) is distinct from 'array') then raise check_violation;end if;
 if p_expected_version=0 then insert into public.career_profile(employee_id) values(self);else perform 1 from public.career_profile where employee_id=self and version=p_expected_version for update;if not found then raise serialization_failure;end if;end if;
 update public.career_profile set first_it_precision=coalesce(p_values->>'first_it_precision',first_it_precision),first_it_start=nullif(p_values->>'first_it_start','')::date,education=public.career_entries(p_values->'education'),prior_employment=public.career_entries(p_values->'prior_employment'),certificates=public.career_entries(p_values->'certificates'),role_tags=array(select jsonb_array_elements_text(p_values->'role_tags')),skill_tags=array(select jsonb_array_elements_text(p_values->'skill_tags')),confirmed_at=null,version=version+1,updated_at=now() where employee_id=self;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'UPDATE','career_profile',self);
end;$$;

-- 경력 삭제는 본인 버전 확인 후 보관 처리. 공식 Assignment/원본 이력은 삭제하지 않는다.
create function public.archive_own_career(p_id uuid,p_version int) returns void language plpgsql security definer set search_path='' as $$
declare self uuid:=public.current_employee_id();begin
 if self is null then raise insufficient_privilege;end if;
 perform 1 from public.career_profile where employee_id=self for update;
 update public.career set archived_at=now(),version=version+1 where id=p_id and employee_id=self and version=p_version and archived_at is null;
 if not found then raise serialization_failure;end if;
 update public.career_profile set confirmed_at=null,version=version+1,updated_at=now() where employee_id=self;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'ARCHIVE','career',p_id);
end;$$;
revoke all on function public.career_entries(jsonb),public.archive_own_career(uuid,int) from public,anon;
grant execute on function public.career_entries(jsonb),public.archive_own_career(uuid,int) to authenticated;
create or replace function public.confirm_career_profile(p_expected_version int) returns void language plpgsql security definer set search_path='' as $$declare self uuid:=public.current_employee_id();begin
 if self is null then raise insufficient_privilege;end if;
 perform 1 from public.career_profile where employee_id=self and version=p_expected_version for update;if not found then raise serialization_failure;end if;
 if exists(select 1 from public.career where employee_id=self and needs_review and archived_at is null) then raise check_violation using message='REVIEW_REQUIRED';end if;
 update public.career_profile set confirmed_at=now(),version=version+1 where employee_id=self;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'SELF_CONFIRM','career_profile',self);
end;$$;
commit;
