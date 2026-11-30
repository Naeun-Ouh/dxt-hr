begin;
-- Refuse to bless changed targets while converting the existing snapshot shape.
do $$ begin
 if exists(select 1 from public.expense_migration_batch b where rolled_back_at is null and target_snapshot<>public.expense_migration_snapshot(id)) then raise check_violation using message='TARGET_CHANGED';end if;
end $$;
alter table public.expense_migration_batch drop constraint expense_migration_batch_source_hash_key;
create index expense_migration_source_batches on public.expense_migration_batch(source_hash);
alter table public.expense_item drop constraint expense_item_amount_check;
alter table public.expense_item add constraint expense_item_amount_check check(amount between 1 and 1000000000 or (amount=0 and legacy_source is not null));
-- The claim reference records its creator; item provenance owns each later batch independently.
create or replace function public.guard_legacy_expense() returns trigger language plpgsql set search_path='' as $$
declare c public.expense_claim;
begin
 select * into c from public.expense_claim where id=new.claim_id;
 if (new.legacy_source is not null) is distinct from (c.status='LEGACY') then raise check_violation using message='LEGACY_BOUNDARY';end if;
 if new.legacy_source is not null and (not exists(select 1 from public.expense_migration_batch where id=(new.legacy_source->>'batch_id')::uuid and rolled_back_at is null) or new.attachment_id is not null or new.payment_card_id is not null) then raise check_violation using message='LEGACY_BOUNDARY';end if;
 return new;
end;$$;
create or replace function public.expense_migration_snapshot(p_id uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('claims',coalesce((select jsonb_agg(to_jsonb(c) order by c.id) from public.expense_claim c where exists(select 1 from public.expense_item i where i.claim_id=c.id and i.legacy_source->>'batch_id'=p_id::text)),'[]'::jsonb),
 'items',coalesce((select jsonb_agg(to_jsonb(i) order by i.id) from public.expense_item i where i.legacy_source->>'batch_id'=p_id::text),'[]'::jsonb));
$$;
update public.expense_migration_batch set target_snapshot=public.expense_migration_snapshot(id) where rolled_back_at is null;
create or replace function public.apply_expense_migration(p_id uuid,p_hash text,p_plan_hash text,p_reason text,p_records jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare existing public.expense_migration_batch; r jsonb; c uuid; target uuid; emp uuid; m date; n numeric; date_value date; snapshot jsonb; previous_id uuid; original numeric; policy text; expected numeric;
begin
 if p_id is null or p_hash !~ '^[a-f0-9]{64}$' or p_plan_hash !~ '^[a-f0-9]{64}$' or nullif(trim(p_reason),'') is null or jsonb_typeof(p_records)<>'array' or jsonb_array_length(p_records)=0 or jsonb_array_length(p_records)>10000 then raise check_violation using message='INVALID_BATCH';end if;
 perform pg_advisory_xact_lock(hashtextextended('legacy-expense-batches',0));
 select * into existing from public.expense_migration_batch where id=p_id for update;
 if found then
  if existing.id<>p_id or existing.source_hash<>p_hash or existing.plan_hash<>p_plan_hash or existing.manifest<>p_records or existing.rolled_back_at is not null then raise check_violation using message='BATCH_CONFLICT';end if;
  if public.expense_migration_snapshot(p_id)<>existing.target_snapshot then raise check_violation using message='TARGET_CHANGED';end if;
  return jsonb_build_object('status','REPLAY','count',jsonb_array_length(p_records));
 end if;
 insert into public.expense_migration_batch(id,source_hash,plan_hash,reason,manifest) values(p_id,p_hash,p_plan_hash,p_reason,p_records);
 for r in select value from jsonb_array_elements(p_records) order by value->>'employee_id',value->>'month',value->>'source_key' loop
  emp:=(r->>'employee_id')::uuid; m:=(r->>'month')::date; n:=(r->>'amount')::numeric;
  if emp is null or not exists(select 1 from public.employee where id=emp) or m is null or m<>date_trunc('month',m)::date or m<'2026-01-01' or m>'2026-10-01' or n is null or n<>trunc(n) or n<0 or n>1000000000 or nullif(r->>'original_amount','') is null then raise check_violation using message='UNRESOLVED_RECORD';end if;
  original:=(r->>'original_amount')::numeric; policy:=coalesce(r->>'rounding_policy','EXACT');
  if original<0 or original>1000000000 or original::text in ('NaN','Infinity','-Infinity') then raise check_violation using message='AMOUNT_POLICY';end if;
  expected:=case policy when 'EXACT' then original when 'HALF_UP' then round(original) when 'TRUNCATE' then trunc(original) when 'CEILING' then ceil(original) else null end;
  if expected is null or n<>expected then raise check_violation using message='AMOUNT_POLICY';end if;
  select b.id into previous_id from public.expense_migration_batch b
   where b.id<>p_id and exists(select 1 from jsonb_array_elements(b.manifest) x where x->>'source_key'=r->>'source_key')
   order by b.applied_at desc,b.id desc limit 1;
  if previous_id is not null and (r->>'reimport_from_batch' is distinct from previous_id::text or not exists(select 1 from public.expense_migration_batch where id=previous_id and rolled_back_at is not null)) then raise check_violation using message='SOURCE_ROW_ALREADY_IMPORTED_OR_REIMPORT_APPROVAL_REQUIRED';end if;
  if nullif(r->>'source_key','') is null or nullif(r->>'source_row','') is null or nullif(r->>'date_precision','') is null or nullif(r->>'source_sheet','') is null or r->>'source_key' !~ '^[a-f0-9]{64}$' or nullif(r->>'source_file','') is null or r->>'source_sheet'<>'경비 Raw' or (r->>'source_row')::int<2 or r->>'date_precision' not in ('DAY','MONTH','UNKNOWN') then raise check_violation using message='INVALID_PROVENANCE';end if;
  date_value:=nullif(r->>'usage_date','')::date;
  if (r->>'date_precision'='DAY')<>(date_value is not null) then raise check_violation using message='DATE_PRECISION';end if;
  if nullif(r->>'project_id','') is not null and not exists(select 1 from public.project where id=(r->>'project_id')::uuid) then raise check_violation using message='PROJECT_MAPPING';end if;
  -- employee/month lock also uses the unique claim index; concurrent ordinary creation wins or causes rollback.
  select id into c from public.expense_claim where employee_id=emp and usage_month=m for update;
  if found then
   if not exists(select 1 from public.expense_claim where id=c and status='LEGACY') then raise check_violation using message='EXISTING_CLAIM_CONFLICT';end if;
  else
   insert into public.expense_claim(employee_id,usage_month,status,migration_batch_id) values(emp,m,'LEGACY',p_id) returning id into c;
  end if;
  target:=gen_random_uuid();
  insert into public.expense_item(id,claim_id,usage_date,expense_type,merchant,description,account_category,amount,evidence_type,payment_method,project_id,notes,import_filename,import_origin,imported_at,legacy_source)
  values(target,c,date_value,r->>'expense_type',r->>'merchant',r->>'description',r->>'account_category',n::int,null,null,nullif(r->>'project_id','')::uuid,coalesce(r->>'notes',''),r->>'source_file','경비 Raw!'||(r->>'source_row'),now(),
   r || jsonb_build_object('batch_id',p_id,'review_status','REVIEW','payment_status','UNVERIFIED','evidence_status','UNVERIFIED','rounding_policy',policy,'zero_source',original=0,'project_mapping_status',case when nullif(r->>'project_id','') is null then 'UNRESOLVED' else 'MAPPED' end));
 end loop;
 snapshot:=public.expense_migration_snapshot(p_id);
 update public.expense_migration_batch set target_snapshot=snapshot where id=p_id;
 return jsonb_build_object('status','APPLIED','count',jsonb_array_length(p_records));
end;$$;
create or replace function public.rollback_expense_migration(p_id uuid) returns text language plpgsql set search_path='' as $$
declare b public.expense_migration_batch; claim_ids uuid[];
begin
 perform pg_advisory_xact_lock(hashtextextended('legacy-expense-batches',0));
 select * into b from public.expense_migration_batch where id=p_id for update;
 if not found then raise check_violation using message='UNKNOWN_BATCH';end if;
 if b.rolled_back_at is not null then return 'ALREADY_ROLLED_BACK';end if;
 select array_agg(distinct claim_id) into claim_ids from public.expense_item where legacy_source->>'batch_id'=p_id::text;
 perform 1 from public.expense_claim where id=any(claim_ids) order by id for update;
 perform 1 from public.expense_item where legacy_source->>'batch_id'=p_id::text order by id for update;
 if public.expense_migration_snapshot(p_id)<>b.target_snapshot then raise check_violation using message='TARGET_CHANGED';end if;
 if exists(select 1 from public.expense_attendee a join public.expense_item i on i.id=a.item_id where i.legacy_source->>'batch_id'=p_id::text) or exists(select 1 from public.vehicle_travel_detail v join public.expense_item i on i.id=v.item_id where i.legacy_source->>'batch_id'=p_id::text) or exists(select 1 from public.expense_attachment where claim_id=any(claim_ids)) then raise check_violation using message='TARGET_CHANGED';end if;
 delete from public.expense_item where legacy_source->>'batch_id'=p_id::text;
 delete from public.expense_claim c where id=any(claim_ids) and status='LEGACY' and not exists(select 1 from public.expense_item i where i.claim_id=c.id);
 update public.expense_migration_batch set rolled_back_at=now() where id=p_id;
 return 'ROLLED_BACK';
end;$$;
-- Append-only mapping evidence survives rollback; no personal payloads are copied.
create table public.expense_migration_project_event (
 id uuid primary key default gen_random_uuid(), batch_id uuid not null references public.expense_migration_batch(id),
 source_key text not null, item_id uuid not null, project_id uuid not null references public.project(id),
 reason text not null check(length(trim(reason)) between 1 and 2000), recorded_at timestamptz not null default now(),
 operator_name text not null default session_user
);
alter table public.expense_migration_project_event enable row level security;
revoke all on public.expense_migration_project_event from public,anon,authenticated,service_role;
create function public.guard_expense_mapping_event() returns trigger language plpgsql set search_path='' as $$ begin raise check_violation using message='APPEND_ONLY';end;$$;
create trigger expense_mapping_append_only before update or delete on public.expense_migration_project_event for each row execute function public.guard_expense_mapping_event();
-- Owner-only, offline reviewed project linking. Never edits source evidence or money.
create function public.link_legacy_expense_project(p_item uuid,p_project uuid,p_reason text) returns text language plpgsql set search_path='' as $$
declare i public.expense_item; b public.expense_migration_batch;
begin
 perform pg_advisory_xact_lock(hashtextextended('legacy-expense-batches',0));
 select * into i from public.expense_item where id=p_item for update;
 if not found or i.legacy_source is null or nullif(trim(p_reason),'') is null or not exists(select 1 from public.project where id=p_project) then raise check_violation using message='INVALID_MAPPING';end if;
 select * into b from public.expense_migration_batch where id=(i.legacy_source->>'batch_id')::uuid for update;
 if b.rolled_back_at is not null or public.expense_migration_snapshot(b.id)<>b.target_snapshot then raise check_violation using message='TARGET_CHANGED';end if;
 if i.project_id=p_project then return 'REPLAY';end if;
 if i.project_id is not null then raise check_violation using message='PROJECT_ALREADY_LINKED';end if;
 update public.expense_item set project_id=p_project where id=p_item;
 insert into public.expense_migration_project_event(batch_id,source_key,item_id,project_id,reason) values(b.id,i.legacy_source->>'source_key',p_item,p_project,p_reason);
 update public.expense_migration_batch set target_snapshot=public.expense_migration_snapshot(b.id) where id=b.id;
 return 'LINKED';
end;$$;
revoke all on function public.guard_expense_mapping_event(),public.link_legacy_expense_project(uuid,uuid,text) from public,anon,authenticated,service_role;
commit;
