begin;
-- Nullable facts only. No data import, membership grant, or default amount.
alter table public.organization add column responsible_employee_id uuid references public.employee(id), add column responsible_since date;
alter table public.organization add constraint organization_responsibility check ((responsible_employee_id is null)=(responsible_since is null) and (responsible_since is null or responsible_since>='1900-01-01'));
grant insert(responsible_employee_id,responsible_since),update(responsible_employee_id,responsible_since) on public.organization to authenticated;
alter table public.audit_log add column metadata_json jsonb;
create function public.audit_organization_responsibility() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (tg_op='INSERT' and new.responsible_employee_id is not null) or (tg_op='UPDATE' and (new.responsible_employee_id,new.responsible_since) is distinct from (old.responsible_employee_id,old.responsible_since)) then
  insert into public.audit_log(actor_id,action,entity_type,entity_id,metadata_json) values(auth.uid(),'RESPONSIBILITY_CHANGE','organization',new.id,jsonb_build_object('previous_employee_id',old.responsible_employee_id,'previous_since',old.responsible_since,'employee_id',new.responsible_employee_id,'since',new.responsible_since));
 end if;return new;
end;$$;
revoke all on function public.audit_organization_responsibility() from public,anon,authenticated;
create trigger organization_responsibility_audit after insert or update on public.organization for each row execute function public.audit_organization_responsibility();

alter table public.project_contract add column start_date date,add column end_date date;
alter table public.project_contract add constraint contract_period check ((start_date is null or start_date>='1900-01-01') and (end_date is null or end_date>='1900-01-01') and (start_date is null or end_date is null or end_date>=start_date));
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
   insert into public.project_contract(id,project_id,title,contract_date,amount,currency,vat,verification,reference,start_date,end_date) values(rid,p_project,r->>'title',nullif(r->>'contract_date','')::date,nullif(r->>'amount',''),nullif(r->>'currency',''),r->>'vat',r->>'verification',nullif(r->>'reference',''),nullif(r->>'start_date','')::date,nullif(r->>'end_date','')::date);
  else
   update public.project_contract set title=r->>'title',contract_date=nullif(r->>'contract_date','')::date,amount=nullif(r->>'amount',''),currency=nullif(r->>'currency',''),vat=r->>'vat',verification=r->>'verification',reference=nullif(r->>'reference',''),start_date=case when r ? 'start_date' then nullif(r->>'start_date','')::date else start_date end,end_date=case when r ? 'end_date' then nullif(r->>'end_date','')::date else end_date end,version=version+1,updated_at=now() where id=rid and project_id=p_project and version=ver;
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
   insert into public.assignment_month(id,assignment_id,month,mm,amount,currency,vat,reference) values(rid,aid,m,nullif(r->>'mm',''),nullif(r->>'amount',''),nullif(r->>'currency',''),r->>'vat',nullif(r->>'reference',''));
  else
   update public.assignment_month set mm=nullif(r->>'mm',''),amount=nullif(r->>'amount',''),currency=nullif(r->>'currency',''),vat=r->>'vat',reference=nullif(r->>'reference',''),version=version+1,updated_at=now() where id=rid and assignment_id=aid and month=m and version=ver;
   if not found then raise serialization_failure; end if;
  end if;
  insert into public.project_commercial_revision(project_id,entity_id,kind,version,snapshot,actor_id) select p_project,id,'MONTH',version,to_jsonb(saved_month),auth.uid() from public.assignment_month saved_month where id=rid;
  insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(p_project,rid,'MONTH_SAVE',auth.uid());
 end loop;
end; $$;

alter table public.project add column catalog_visible boolean not null default true;
create function public.set_project_catalog_visibility(p_id uuid,p_version integer,p_visible boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.has_app_capability('PROJECT_MANAGE') then raise insufficient_privilege;end if;
 if p_visible is null then raise invalid_parameter_value;end if;
 update public.project set catalog_visible=p_visible,version=version+1 where id=p_id and version=p_version;
 if not found then raise serialization_failure;end if;
 insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(p_id,p_id,case when p_visible then 'CATALOG_PUBLISH' else 'CATALOG_HIDE' end,auth.uid());
end;$$;
revoke all on function public.set_project_catalog_visibility(uuid,integer,boolean) from public,anon;
grant execute on function public.set_project_catalog_visibility(uuid,integer,boolean) to authenticated;
create or replace function public.project_catalog() returns table(id uuid,name text) language sql stable security definer set search_path='' as $$
 select p.id,p.name from public.project p where public.has_app_capability('EMPLOYEE_ACCESS') and (p.catalog_visible or public.has_app_capability('PROJECT_MANAGE') or exists(select 1 from public.career c where c.employee_id=public.current_employee_id() and c.project_id=p.id)) order by p.id;
$$;

-- Preserve existing personal history while rejecting newly selected unpublished projects.
create function public.guard_career_project_catalog() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.project_id is not null and (tg_op='INSERT' or new.project_id is distinct from old.project_id) and not exists(select 1 from public.project where id=new.project_id and catalog_visible) then raise check_violation using message='Project is not available for selection';end if;
 return new;
end;$$;
revoke all on function public.guard_career_project_catalog() from public,anon,authenticated;
create trigger career_project_catalog before insert or update on public.career for each row execute function public.guard_career_project_catalog();

-- Original offline writer remains owner-only. CEO review uses a distinct checked boundary.
alter table public.expense_migration_project_event add column previous_project_id uuid references public.project(id),add column actor_id uuid references auth.users(id);
grant select on public.expense_migration_project_event to authenticated;
create policy expense_mapping_ceo_read on public.expense_migration_project_event for select to authenticated using(public.has_app_capability('PROJECT_MANAGE'));
create function public.review_legacy_expense_project(p_item uuid,p_project uuid,p_expected uuid,p_reason text) returns text language plpgsql security definer set search_path='' as $$
declare i public.expense_item;b public.expense_migration_batch;
begin
 if not public.has_app_capability('PROJECT_MANAGE') then raise insufficient_privilege;end if;
 if p_reason is null or length(trim(p_reason)) not between 1 and 2000 then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtextextended('legacy-expense-batches',0));
 select * into i from public.expense_item where id=p_item for update;
 if not found or i.legacy_source is null or not exists(select 1 from public.project where id=p_project and catalog_visible) then raise check_violation using message='INVALID_MAPPING';end if;
 select * into b from public.expense_migration_batch where id=(i.legacy_source->>'batch_id')::uuid for update;
 if not found or b.rolled_back_at is not null or public.expense_migration_snapshot(b.id)<>b.target_snapshot then raise check_violation using message='TARGET_CHANGED';end if;
 if i.project_id is not distinct from p_project then return 'REPLAY';end if;
 if i.project_id is distinct from p_expected then raise serialization_failure;end if;
 update public.expense_item set project_id=p_project where id=p_item;
 insert into public.expense_migration_project_event(batch_id,source_key,item_id,project_id,reason,previous_project_id,actor_id) values(b.id,i.legacy_source->>'source_key',p_item,p_project,trim(p_reason),i.project_id,auth.uid());
 update public.expense_migration_batch set target_snapshot=public.expense_migration_snapshot(b.id) where id=b.id;
 return 'REVIEWED';
end;$$;
revoke all on function public.review_legacy_expense_project(uuid,uuid,uuid,text) from public,anon,service_role;
grant execute on function public.review_legacy_expense_project(uuid,uuid,uuid,text) to authenticated;
commit;
