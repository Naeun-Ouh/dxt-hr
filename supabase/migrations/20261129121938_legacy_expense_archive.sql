begin;
-- Historical archive is not a submission/payment state. No ordinary writer accepts it.
alter table public.expense_claim drop constraint expense_claim_status_check;
alter table public.expense_claim add constraint expense_claim_status_check check(status in ('DRAFT','SUBMITTED','LOCKED','PAID','LEGACY'));
create table public.expense_migration_batch (
 id uuid primary key, source_hash text not null unique check(source_hash ~ '^[a-f0-9]{64}$'),
 plan_hash text not null check(plan_hash ~ '^[a-f0-9]{64}$'),
 reason text not null check(length(trim(reason)) between 1 and 2000),
 applied_at timestamptz not null default now(), rolled_back_at timestamptz,
 manifest jsonb not null, target_snapshot jsonb not null default '{}'::jsonb
);
alter table public.expense_migration_batch enable row level security;
revoke all on public.expense_migration_batch from public,anon,authenticated,service_role;
grant select on public.expense_migration_batch to authenticated;
create policy expense_migration_read on public.expense_migration_batch for select to authenticated using(public.has_app_capability('EXPENSE_MANAGE'));
alter table public.expense_claim add column migration_batch_id uuid references public.expense_migration_batch(id);
alter table public.expense_claim add constraint expense_legacy_state check((status='LEGACY')=(migration_batch_id is not null));
alter table public.expense_claim add constraint expense_legacy_no_payment check(status<>'LEGACY' or (submitted_at is null and payment_date is null and locked_at is null));
alter table public.expense_item add column legacy_source jsonb;
alter table public.expense_item alter column usage_date drop not null;
alter table public.expense_item alter column evidence_type drop not null;
alter table public.expense_item alter column payment_method drop not null;
alter table public.expense_item add constraint expense_normal_required check(legacy_source is not null or (usage_date is not null and evidence_type is not null and payment_method is not null));
create unique index expense_legacy_source_key on public.expense_item((legacy_source->>'source_key')) where legacy_source is not null;
-- Prevent attaching provenance to a normal claim or moving archived items through ordinary RPCs.
create function public.guard_legacy_expense() returns trigger language plpgsql set search_path='' as $$
declare c public.expense_claim;
begin
 select * into c from public.expense_claim where id=new.claim_id;
 if (new.legacy_source is not null) is distinct from (c.status='LEGACY') then raise check_violation using message='LEGACY_BOUNDARY';end if;
 if new.legacy_source is not null and (new.legacy_source->>'batch_id' is distinct from c.migration_batch_id::text or new.attachment_id is not null or new.payment_card_id is not null) then raise check_violation using message='LEGACY_BOUNDARY';end if;
 return new;
end;$$;
create trigger expense_legacy_boundary before insert or update on public.expense_item for each row execute function public.guard_legacy_expense();
-- Snapshot includes complete rows, not only totals, so rollback refuses post-import edits.
create function public.expense_migration_snapshot(p_id uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('claims',coalesce((select jsonb_agg(to_jsonb(c) order by c.id) from public.expense_claim c where migration_batch_id=p_id),'[]'::jsonb),
 'items',coalesce((select jsonb_agg(to_jsonb(i) order by i.id) from public.expense_item i join public.expense_claim c on c.id=i.claim_id where c.migration_batch_id=p_id),'[]'::jsonb));
$$;
-- Owner-operated offline migration function. No API role can invoke it, including service_role.
-- SECURITY INVOKER deliberately retains the operator's privileges; no browser bypass path.
create function public.apply_expense_migration(p_id uuid,p_hash text,p_plan_hash text,p_reason text,p_records jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare existing public.expense_migration_batch; r jsonb; c uuid; target uuid; emp uuid; m date; n numeric; date_value date; snapshot jsonb;
begin
 if p_id is null or p_hash !~ '^[a-f0-9]{64}$' or p_plan_hash !~ '^[a-f0-9]{64}$' or nullif(trim(p_reason),'') is null or jsonb_typeof(p_records)<>'array' or jsonb_array_length(p_records)=0 or jsonb_array_length(p_records)>10000 then raise check_violation using message='INVALID_BATCH';end if;
 perform pg_advisory_xact_lock(hashtextextended('legacy-expense:'||p_hash,0));
 select * into existing from public.expense_migration_batch where source_hash=p_hash or id=p_id for update;
 if found then
  if existing.id<>p_id or existing.source_hash<>p_hash or existing.plan_hash<>p_plan_hash or existing.manifest<>p_records or existing.rolled_back_at is not null then raise check_violation using message='BATCH_CONFLICT';end if;
  if public.expense_migration_snapshot(p_id)<>existing.target_snapshot then raise check_violation using message='TARGET_CHANGED';end if;
  return jsonb_build_object('status','REPLAY','count',jsonb_array_length(p_records));
 end if;
 insert into public.expense_migration_batch(id,source_hash,plan_hash,reason,manifest) values(p_id,p_hash,p_plan_hash,p_reason,p_records);
 for r in select value from jsonb_array_elements(p_records) order by value->>'employee_id',value->>'month',value->>'source_key' loop
  emp:=(r->>'employee_id')::uuid; m:=(r->>'month')::date; n:=(r->>'amount')::numeric;
  if emp is null or not exists(select 1 from public.employee where id=emp) or m is null or m<>date_trunc('month',m)::date or m<'2026-01-01' or m>'2026-10-01' or n is null or n<>trunc(n) or n<1 or n>1000000000 or nullif(r->>'original_amount','') is null or (r->>'original_amount')::numeric<>n then raise check_violation using message='UNRESOLVED_RECORD';end if;
  if nullif(r->>'source_key','') is null or nullif(r->>'source_row','') is null or nullif(r->>'date_precision','') is null or nullif(r->>'source_sheet','') is null or r->>'source_key' !~ '^[a-f0-9]{64}$' or nullif(r->>'source_file','') is null or r->>'source_sheet'<>'경비 Raw' or (r->>'source_row')::int<2 or r->>'date_precision' not in ('DAY','MONTH','UNKNOWN') then raise check_violation using message='INVALID_PROVENANCE';end if;
  date_value:=nullif(r->>'usage_date','')::date;
  if (r->>'date_precision'='DAY')<>(date_value is not null) then raise check_violation using message='DATE_PRECISION';end if;
  if nullif(r->>'project_id','') is not null and not exists(select 1 from public.project where id=(r->>'project_id')::uuid) then raise check_violation using message='PROJECT_MAPPING';end if;
  -- employee/month lock also uses the unique claim index; concurrent ordinary creation wins or causes rollback.
  select id into c from public.expense_claim where employee_id=emp and usage_month=m for update;
  if found then
   if not exists(select 1 from public.expense_claim where id=c and migration_batch_id=p_id) then raise check_violation using message='EXISTING_CLAIM_CONFLICT';end if;
  else
   insert into public.expense_claim(employee_id,usage_month,status,migration_batch_id) values(emp,m,'LEGACY',p_id) returning id into c;
  end if;
  target:=gen_random_uuid();
  insert into public.expense_item(id,claim_id,usage_date,expense_type,merchant,description,account_category,amount,evidence_type,payment_method,project_id,notes,import_filename,import_origin,imported_at,legacy_source)
  values(target,c,date_value,r->>'expense_type',r->>'merchant',r->>'description',r->>'account_category',n::int,null,null,nullif(r->>'project_id','')::uuid,coalesce(r->>'notes',''),r->>'source_file','경비 Raw!'||(r->>'source_row'),now(),
   r || jsonb_build_object('batch_id',p_id,'review_status','REVIEW','payment_status','UNVERIFIED','evidence_status','UNVERIFIED'));
 end loop;
 snapshot:=public.expense_migration_snapshot(p_id);
 update public.expense_migration_batch set target_snapshot=snapshot where id=p_id;
 return jsonb_build_object('status','APPLIED','count',jsonb_array_length(p_records));
end;$$;
create function public.rollback_expense_migration(p_id uuid) returns text language plpgsql set search_path='' as $$
declare b public.expense_migration_batch;
begin
 select * into b from public.expense_migration_batch where id=p_id for update;
 if not found then raise check_violation using message='UNKNOWN_BATCH';end if;
 if b.rolled_back_at is not null then return 'ALREADY_ROLLED_BACK';end if;
 perform 1 from public.expense_claim where migration_batch_id=p_id order by id for update;
 perform 1 from public.expense_item where claim_id in(select id from public.expense_claim where migration_batch_id=p_id) order by id for update;
 if public.expense_migration_snapshot(p_id)<>b.target_snapshot then raise check_violation using message='TARGET_CHANGED';end if;
 if exists(select 1 from public.expense_attendee a join public.expense_item i on i.id=a.item_id join public.expense_claim c on c.id=i.claim_id where c.migration_batch_id=p_id) or exists(select 1 from public.vehicle_travel_detail v join public.expense_item i on i.id=v.item_id join public.expense_claim c on c.id=i.claim_id where c.migration_batch_id=p_id) or exists(select 1 from public.expense_attachment where claim_id in(select id from public.expense_claim where migration_batch_id=p_id)) then raise check_violation using message='TARGET_CHANGED';end if;
 delete from public.expense_item where claim_id in(select id from public.expense_claim where migration_batch_id=p_id);
 delete from public.expense_claim where migration_batch_id=p_id;
 update public.expense_migration_batch set rolled_back_at=now() where id=p_id;
 return 'ROLLED_BACK';
end;$$;
revoke all on function public.guard_legacy_expense(),public.expense_migration_snapshot(uuid),public.apply_expense_migration(uuid,text,text,text,jsonb),public.rollback_expense_migration(uuid) from public,anon,authenticated,service_role;
commit;
