begin;
-- Raw immutable evidence remains intact; only CEO may retrieve official project data.
alter policy carryover_case_read on public.leave_carryover_case using (public.has_app_capability('PROJECT_MANAGE'));
alter policy carryover_evidence_read on public.leave_carryover_evidence using (public.has_app_capability('PROJECT_MANAGE'));
alter policy carryover_review_read on public.leave_carryover_review_event using (public.has_app_capability('PROJECT_MANAGE'));
alter policy benefit_operation_read on public.leave_benefit_operation using (public.has_app_capability('PROJECT_MANAGE'));

create function public.carryover_cases(p_manage boolean default false)
returns table(id uuid,employee_id uuid,year integer,state text,project_end date,version integer,captured_at timestamptz,reviewed_at timestamptz,use_before_year_end boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_app_capability('EMPLOYEE_ACCESS') or (p_manage and not public.has_app_capability('LEAVE_MANAGE')) then raise exception 'Denied' using errcode='42501';end if;
 return query select c.id,c.employee_id,c.year,c.state,
 case when public.has_app_capability('PROJECT_MANAGE') then c.project_end else null::date end,
 c.version,c.captured_at,c.reviewed_at,c.project_end<=make_date(c.year,12,31)
 from public.leave_carryover_case c where p_manage or c.employee_id=public.current_employee_id();
end;$$;
create function public.carryover_evidence()
returns table(id uuid,case_id uuid,version integer,mode text,snapshot jsonb,actor_id uuid,captured_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_app_capability('LEAVE_MANAGE') then raise exception 'Denied' using errcode='42501';end if;
 return query select e.id,e.case_id,e.version,e.mode,
 case when public.has_app_capability('PROJECT_MANAGE') then e.snapshot else jsonb_build_object('as_of',e.snapshot->'as_of') end,
 e.actor_id,e.captured_at from public.leave_carryover_evidence e;
end;$$;
create function public.carryover_reviews()
returns table(id uuid,case_id uuid,version integer,state text,note text,actor_id uuid,occurred_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_app_capability('LEAVE_MANAGE') then raise exception 'Denied' using errcode='42501';end if;
 return query select e.id,e.case_id,e.version,e.state,
 case when public.has_app_capability('PROJECT_MANAGE') then e.note else ''::text end,
 e.actor_id,e.occurred_at from public.leave_carryover_review_event e;
end;$$;
create function public.leave_benefit_operations()
returns table(id uuid,employee_id uuid,kind text,to_source uuid,days numeric,reason text,occurred_at timestamptz,plan jsonb)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_app_capability('LEAVE_MANAGE') then raise exception 'Denied' using errcode='42501';end if;
 return query select o.id,o.employee_id,o.kind,o.to_source,o.days,
 case when public.has_app_capability('PROJECT_MANAGE') then o.reason else ''::text end,o.occurred_at,
 case when public.has_app_capability('PROJECT_MANAGE') then o.plan else o.plan #- '{details,project_end}' end
 from public.leave_benefit_operation o;
end;$$;
-- Remove official dates from every new preview, including CEO previews. Apply compares
-- the same sanitized preview and all existing case/source versions; no business rule changes.
do $$declare definition text;anchor text:='''project_end'',c.project_end,';begin
 definition:=pg_get_functiondef('public.preview_leave_benefit(text,uuid,uuid)'::regprocedure);
 if (length(definition)-length(replace(definition,anchor,'')))/length(anchor)<>1 then raise exception 'Unexpected benefit preview definition';end if;
 execute replace(definition,anchor,'');
end;$$;
revoke all on function public.carryover_cases(boolean),public.carryover_evidence(),public.carryover_reviews(),public.leave_benefit_operations() from public,anon,authenticated;
grant execute on function public.carryover_cases(boolean),public.carryover_evidence(),public.carryover_reviews(),public.leave_benefit_operations() to authenticated;
commit;
