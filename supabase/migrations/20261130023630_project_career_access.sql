begin;
create or replace function public.has_app_capability(requested text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.app_memberships m where m.user_id=auth.uid() and m.status='ACTIVE'
 and not exists(select 1 from public.employee e where e.auth_user_id=m.user_id and e.employment_status='INACTIVE')
 and case requested when 'EMPLOYEE_ACCESS' then cardinality(m.roles)>0
 when 'HR_CERTIFICATE_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'EMPLOYMENT_CONTRACT_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'EMPLOYMENT_CONTRACT_PRIVATE_ACCESS' then m.roles @> array['CEO']::text[] or (m.roles @> array['ADMIN']::text[] and m.capabilities @> array['PRIVATE_HR_ACCESS']::text[])
 when 'EMPLOYMENT_CONTRACT_COMPANY_SIGN' then m.roles @> array['CEO']::text[]
 when 'EMPLOYEE_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'EXPENSE_MANAGE' then m.roles && array['ADMIN','CEO','EXPENSE_ADMIN']::text[]
 when 'PROJECT_MANAGE' then m.roles @> array['CEO']::text[]
 when 'TEAM_PROJECT_READ' then false
 when 'TEAM_CAREER_READ' then false
 when 'CAREER_PROFILE_READ' then m.roles && array['ADMIN','CEO']::text[] and m.capabilities @> array[requested]
 when 'CAREER_PROFILE_EXPORT' then m.roles && array['ADMIN','CEO']::text[] and m.capabilities @> array[requested]
 when 'CAREER_PROFILE_MANAGE' then m.roles && array['ADMIN','CEO']::text[] and m.capabilities @> array[requested]
 when 'ONBOARDING_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'OFFBOARDING_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'ANNOUNCEMENT_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'HOLIDAY_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'LEAVE_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'TEAM_LEAVE_APPROVE' then m.roles && array['ADMIN','CEO','TEAM_LEADER']::text[]
 when 'TEAM_LEAVE_REASON_READ' then m.roles && array['ADMIN','CEO','TEAM_LEADER']::text[]
 when 'SETTINGS_MANAGE' then m.roles && array['ADMIN','CEO']::text[]
 when 'FAMILY_EVENT_REVIEW' then m.roles @> array['CEO']::text[]
 when 'RESIGNATION_REASON_ACCESS' then m.roles @> array['CEO']::text[]
 when 'ASSET_MANAGE' then m.roles && array['ADMIN','CEO','IT_ADMIN']::text[]
 when 'WINDOWS_MANAGE' then m.roles && array['ADMIN','CEO','IT_ADMIN']::text[]
 when 'ACCOUNT_MANAGE' then m.roles && array['ADMIN','CEO','IT_ADMIN']::text[]
 when 'WINDOWS_KEY_REVEAL' then m.roles @> array['IT_ADMIN']::text[] or (m.roles && array['ADMIN','CEO']::text[] and m.capabilities @> array['WINDOWS_KEY_REVEAL']::text[])
 when 'ACCOUNT_PASSWORD_REVEAL' then m.roles @> array['IT_ADMIN']::text[] or (m.roles && array['ADMIN','CEO']::text[] and m.capabilities @> array['ACCOUNT_PASSWORD_REVEAL']::text[])
 when 'PRIVATE_HR_ACCESS' then m.roles @> array['CEO']::text[] or (m.roles @> array['ADMIN']::text[] and m.capabilities @> array['PRIVATE_HR_ACCESS']::text[]) else false end);
$$;

alter table public.app_memberships drop constraint app_memberships_capabilities_check;
alter table public.app_memberships add constraint app_memberships_capabilities_check check (
 array_position(capabilities,null) is null and capabilities <@ array['PRIVATE_HR_ACCESS','WINDOWS_KEY_REVEAL','ACCOUNT_PASSWORD_REVEAL','CAREER_PROFILE_READ','CAREER_PROFILE_EXPORT','CAREER_PROFILE_MANAGE']::text[]);
create or replace function public.can_read_assignment(p_employee uuid) returns boolean
language sql stable security definer set search_path='' as $$ select public.has_app_capability('PROJECT_MANAGE'); $$;
create or replace function public.can_read_career(p_employee uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select public.has_app_capability('EMPLOYEE_ACCESS') and (p_employee=public.current_employee_id() or public.has_app_capability('CAREER_PROFILE_READ'));
$$;
drop policy project_read on public.project;
create policy project_read on public.project for select to authenticated using(public.has_app_capability('PROJECT_MANAGE'));
-- Narrow catalog deliberately contains no execution, customer or commercial fields.
create function public.project_catalog() returns table(id uuid,name text)
language sql stable security definer set search_path='' as $$
 select p.id,p.name from public.project p where public.has_app_capability('EMPLOYEE_ACCESS') order by p.id;
$$;
revoke all on function public.project_catalog() from public,anon;
grant execute on function public.project_catalog() to authenticated;
-- Expense/leave eligibility retains existing own-assignment policy without exposing assignment rows.
create function public.own_project_catalog() returns table(id uuid,name text)
language sql stable security definer set search_path='' as $$
 select p.id,p.name from public.project p where public.has_app_capability('EMPLOYEE_ACCESS')
 and exists(select 1 from public.project_assignment a where a.project_id=p.id and a.employee_id=public.current_employee_id()) order by p.id;
$$;
revoke all on function public.own_project_catalog() from public,anon;
grant execute on function public.own_project_catalog() to authenticated;
commit;
