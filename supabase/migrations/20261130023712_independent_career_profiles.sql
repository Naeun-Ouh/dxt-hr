begin;
alter table public.career alter column assignment_id drop not null;
alter table public.career add column project_id uuid references public.project(id), add column prior_project_name text not null default '', add column start_date date, add column end_date date, add column source_kind text not null default 'DXT' check(source_kind in ('DXT','PRIOR')), add column needs_review boolean not null default true;
-- Existing known assignment periods are a one-time reviewed legacy snapshot, never synchronized.
update public.career c set project_id=a.project_id,start_date=a.start_date,end_date=a.end_date from public.project_assignment a where a.id=c.assignment_id;
alter table public.career drop constraint career_job_function_check, drop constraint career_role_check, drop constraint career_responsibilities_check;
alter table public.career add check(length(job_function)<=100),add check(length(role)<=100),add check(length(responsibilities)<=10000),add check(length(prior_project_name)<=200),add check(end_date is null or (start_date is not null and end_date>=start_date)),add check(start_date is null or start_date between '1900-01-01' and '9999-12-31');
create function public.career_profile_integrity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='UPDATE' and (NEW.employee_id<>OLD.employee_id or NEW.assignment_id is distinct from OLD.assignment_id) then raise check_violation; end if;
 if NEW.assignment_id is not null and not exists(select 1 from public.project_assignment where id=NEW.assignment_id and employee_id=NEW.employee_id) then raise check_violation;end if;
 if not NEW.needs_review and (NEW.start_date is null or (NEW.source_kind='DXT' and NEW.project_id is null) or (NEW.source_kind='PRIOR' and length(trim(NEW.prior_project_name))=0)) then raise check_violation;end if;
 if NEW.source_kind='PRIOR' and NEW.project_id is not null then raise check_violation;end if;
 if exists(select 1 from unnest(NEW.skills) s where s is null or length(trim(s)) not between 1 and 100) then raise check_violation;end if;
 return NEW;
end;$$;
drop trigger career_integrity on public.career;
create trigger career_integrity before insert or update on public.career for each row execute function public.career_profile_integrity();
create table public.career_profile(employee_id uuid primary key references public.employee(id),first_it_start date check(first_it_start between '1900-01-01' and '9999-12-31'),education text[] not null default '{}',prior_employment text[] not null default '{}',certificates text[] not null default '{}',role_tags text[] not null default '{}',skill_tags text[] not null default '{}',version int not null default 1 check(version>0),updated_at timestamptz not null default now(),update_requested_at timestamptz,update_requested_by uuid references auth.users(id),confirmed_at timestamptz);
alter table public.career_profile enable row level security;
revoke all on public.career_profile from public,anon,authenticated;
grant select on public.career_profile to authenticated;
grant all on public.career_profile to service_role;
create policy career_profile_read on public.career_profile for select to authenticated using(public.can_read_career(employee_id));
create function public.valid_career_texts(v text[]) returns boolean language sql immutable set search_path='' as $$select cardinality(v)<=50 and not exists(select 1 from unnest(v) s where s is null or length(trim(s)) not between 1 and 500);$$;
alter table public.career_profile add check(public.valid_career_texts(education) and public.valid_career_texts(prior_employment) and public.valid_career_texts(certificates) and public.valid_career_texts(role_tags) and public.valid_career_texts(skill_tags));
create or replace function public.save_career(p_id uuid,p_values jsonb,p_expected_version int) returns uuid language plpgsql security definer set search_path='' as $$
declare self uuid:=public.current_employee_id();begin
 if self is null then raise insufficient_privilege;end if;
 if p_expected_version is null or p_expected_version<0 or jsonb_typeof(p_values) is distinct from 'object' or exists(select 1 from jsonb_object_keys(p_values) k where k not in ('project_id','prior_project_name','start_date','end_date','source_kind','job_function','role','responsibilities','skills')) then raise check_violation;end if;
 if jsonb_typeof(p_values->'skills') is distinct from 'array' then raise check_violation;end if;
 -- Serialize profile confirmation with every career edit; confirmation covers a coherent snapshot.
 insert into public.career_profile(employee_id) values(self) on conflict do nothing;
 perform 1 from public.career_profile where employee_id=self for update;
 if p_expected_version=0 then
 insert into public.career(id,employee_id,project_id,prior_project_name,start_date,end_date,source_kind,job_function,role,responsibilities,skills,needs_review)
 values(p_id,self,nullif(p_values->>'project_id','')::uuid,coalesce(p_values->>'prior_project_name',''),nullif(p_values->>'start_date','')::date,nullif(p_values->>'end_date','')::date,p_values->>'source_kind',coalesce(p_values->>'job_function',''),coalesce(p_values->>'role',''),coalesce(p_values->>'responsibilities',''),array(select jsonb_array_elements_text(p_values->'skills')),false);
 else
 update public.career set project_id=nullif(p_values->>'project_id','')::uuid,prior_project_name=coalesce(p_values->>'prior_project_name',''),start_date=nullif(p_values->>'start_date','')::date,end_date=nullif(p_values->>'end_date','')::date,source_kind=p_values->>'source_kind',job_function=coalesce(p_values->>'job_function',''),role=coalesce(p_values->>'role',''),responsibilities=coalesce(p_values->>'responsibilities',''),skills=array(select jsonb_array_elements_text(p_values->'skills')),needs_review=false,version=version+1,updated_at=now() where id=p_id and employee_id=self and version=p_expected_version;
 if not found then raise serialization_failure;end if;
 end if;
 update public.career_profile set confirmed_at=null,updated_at=now(),version=version+1 where employee_id=self;
 return p_id;
end;$$;
create function public.save_career_batch(p_rows jsonb) returns void language plpgsql security definer set search_path='' as $$
declare r jsonb;begin
 if public.current_employee_id() is null then raise insufficient_privilege;end if;
 if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows)>100 or jsonb_array_length(p_rows)=0 then raise check_violation;end if;
 if (select count(distinct value->>'id') from jsonb_array_elements(p_rows))<>jsonb_array_length(p_rows) then raise check_violation;end if;
 for r in select value from jsonb_array_elements(p_rows) loop
 if exists(select 1 from jsonb_object_keys(r) k where k not in ('id','version','values')) then raise check_violation;end if;
 perform public.save_career((r->>'id')::uuid,r->'values',(r->>'version')::int);
 end loop;
end;$$;
create function public.save_career_profile(p_values jsonb,p_expected_version int) returns void language plpgsql security definer set search_path='' as $$
declare self uuid:=public.current_employee_id();begin
 if self is null then raise insufficient_privilege;end if;
 if p_expected_version is null or p_expected_version<0 or jsonb_typeof(p_values) is distinct from 'object' or exists(select 1 from jsonb_object_keys(p_values) k where k not in ('first_it_start','education','prior_employment','certificates','role_tags','skill_tags')) then raise check_violation;end if;
 if exists(select 1 from unnest(array['education','prior_employment','certificates','role_tags','skill_tags']) k where jsonb_typeof(p_values->k) is distinct from 'array') then raise check_violation;end if;
 if p_expected_version=0 then insert into public.career_profile(employee_id) values(self);else perform 1 from public.career_profile where employee_id=self and version=p_expected_version for update;if not found then raise serialization_failure;end if;end if;
 update public.career_profile set first_it_start=nullif(p_values->>'first_it_start','')::date,education=array(select jsonb_array_elements_text(p_values->'education')),prior_employment=array(select jsonb_array_elements_text(p_values->'prior_employment')),certificates=array(select jsonb_array_elements_text(p_values->'certificates')),role_tags=array(select jsonb_array_elements_text(p_values->'role_tags')),skill_tags=array(select jsonb_array_elements_text(p_values->'skill_tags')),confirmed_at=null,version=version+1,updated_at=now() where employee_id=self;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'UPDATE','career_profile',self);
end;$$;
create function public.request_career_update(p_employee uuid) returns void language plpgsql security definer set search_path='' as $$begin
 if not public.has_app_capability('CAREER_PROFILE_MANAGE') or not public.has_app_capability('CAREER_PROFILE_READ') then raise insufficient_privilege;end if;
 insert into public.career_profile(employee_id,update_requested_at,update_requested_by) values(p_employee,now(),auth.uid()) on conflict(employee_id) do update set update_requested_at=now(),update_requested_by=auth.uid(),version=career_profile.version+1;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'REQUEST_UPDATE','career_profile',p_employee);
end;$$;
create function public.confirm_career_profile(p_expected_version int) returns void language plpgsql security definer set search_path='' as $$declare self uuid:=public.current_employee_id();begin
 if self is null then raise insufficient_privilege;end if;
 perform 1 from public.career_profile where employee_id=self and version=p_expected_version for update;if not found then raise serialization_failure;end if;
 if exists(select 1 from public.career where employee_id=self and needs_review) then raise check_violation using message='REVIEW_REQUIRED';end if;
 update public.career_profile set confirmed_at=now(),version=version+1 where employee_id=self;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'SELF_CONFIRM','career_profile',self);
end;$$;
revoke all on function public.career_profile_integrity(),public.valid_career_texts(text[]),public.save_career_batch(jsonb),public.save_career_profile(jsonb,int),public.request_career_update(uuid),public.confirm_career_profile(int) from public,anon;
grant execute on function public.valid_career_texts(text[]),public.save_career_batch(jsonb),public.save_career_profile(jsonb,int),public.request_career_update(uuid),public.confirm_career_profile(int) to authenticated;
create function public.save_career_workspace(p_profile jsonb,p_profile_version int,p_rows jsonb) returns void language plpgsql security definer set search_path='' as $$begin
 if public.current_employee_id() is null then raise insufficient_privilege;end if;
 if p_profile is not null and p_profile <> 'null'::jsonb then perform public.save_career_profile(p_profile,p_profile_version);end if;
 if p_rows is not null and p_rows <> 'null'::jsonb then perform public.save_career_batch(p_rows);end if;
end;$$;
revoke all on function public.save_career_workspace(jsonb,int,jsonb) from public,anon;
grant execute on function public.save_career_workspace(jsonb,int,jsonb) to authenticated;
commit;
