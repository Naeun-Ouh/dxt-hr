-- #67 정정: 프로젝트는 월 제출 Set에 한 번 저장한다. 기존 행 연결/LEGACY 원본은 변경하지 않는다.
-- 신원·소유권·마감·버전을 DB에서 재검사하며 설정과 Grid 저장은 동일 트랜잭션이다.
begin;
alter table public.expense_claim add column project_related boolean not null default false,
 add column project_id uuid references public.project(id);
alter table public.expense_claim add constraint expense_set_project_pair check(project_related=(project_id is not null));
alter table public.expense_item add column raw_amount bigint;

-- 공개 프로젝트 이름과 본인의 기간만 반환. 다른 직원/금액/계약은 조회하지 않는다.
create function public.expense_project_options() returns table(id uuid,name text,periods jsonb)
language sql stable security definer set search_path='' as $$
 select p.id,p.name,coalesce((select jsonb_agg(jsonb_build_object('start',a.start_date,'end',a.end_date)) from public.project_assignment a where a.project_id=p.id and a.employee_id=public.current_employee_id()),'[]'::jsonb)
 from public.project p where p.catalog_visible and public.current_employee_id() is not null order by p.name,p.id;
$$;
revoke all on function public.expense_project_options() from public,anon;
grant execute on function public.expense_project_options() to authenticated;

create or replace function public.save_expense_items(p_claim uuid,p_items jsonb,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare c public.expense_claim; v jsonb; a jsonb; target uuid; expected int; amount_value bigint; type_value text; allocation bigint; month_age int; card public.expense_payment_card; card_id uuid; card_label text; raw_value bigint; prior public.expense_item;
begin
 -- Global dining transaction lock prevents two different submitters consuming the same allowance.
 -- All expense writers take it before claim locks, including edits that release allocations.
 perform pg_advisory_xact_lock(510005);
 select * into c from public.expense_claim where id=p_claim for update;
 if not public.expense_editable(p_claim) then raise insufficient_privilege; end if;
 if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 500 or p_reason is null then raise check_violation; end if;
 month_age:=(extract(year from public.expense_today())::int-extract(year from c.usage_month)::int)*12+extract(month from public.expense_today())::int-extract(month from c.usage_month)::int;
 if month_age>=2 and length(trim(p_reason))=0 then raise check_violation using message='RETRO_REASON'; end if;
 for v in select value from jsonb_array_elements(p_items) loop
  target:=(v->>'id')::uuid; expected:=(v->>'version')::int; type_value:=v->>'expense_type';
  if target is null or expected is null or expected<0 or exists(select 1 from jsonb_object_keys(v) k where k not in ('id','version','usage_date','expense_type','merchant','description','account_category','amount','evidence_type','payment_method','payment_card_id','project_id','trip_context','notes','attachment_id','attendees','vehicle','legacy_summary','import_filename','import_origin')) then raise check_violation; end if;
  if jsonb_typeof(v->'amount') is distinct from 'number' or jsonb_typeof(v->'version') is distinct from 'number' or jsonb_typeof(v->'attendees') is distinct from 'array' then raise check_violation; end if;
  if (v->>'amount')::numeric<>trunc((v->>'amount')::numeric) then raise check_violation using message='INTEGER_AMOUNT_REQUIRED';end if;
  if exists(select 1 from jsonb_array_elements(v->'attendees') entry where jsonb_typeof(entry) is distinct from 'object' or jsonb_typeof(entry->'allocated_amount') is distinct from 'number' or exists(select 1 from jsonb_object_keys(entry) k where k not in ('employee_id','allocated_amount'))) then raise check_violation; end if;
  if v->'vehicle' is not null and v->'vehicle'<>'null'::jsonb then
   if jsonb_typeof(v->'vehicle') is distinct from 'object' or exists(select 1 from jsonb_object_keys(v->'vehicle') k where k not in ('project_or_trip_name','origin','destination','one_way_amount','trip_count')) or jsonb_typeof(v->'vehicle'->'one_way_amount') is distinct from 'number' or jsonb_typeof(v->'vehicle'->'trip_count') is distinct from 'number' then raise check_violation; end if;
  end if;
  if v->'vehicle' is not null and v->'vehicle'<>'null'::jsonb and ((v->'vehicle'->>'one_way_amount')::numeric<>trunc((v->'vehicle'->>'one_way_amount')::numeric) or (v->'vehicle'->>'trip_count')::numeric<>trunc((v->'vehicle'->>'trip_count')::numeric)) then raise check_violation;end if;
  if not exists(select 1 from public.expense_account_category where name=v->>'account_category') then raise check_violation using message='ACCOUNT_CATEGORY'; end if;
  if (v->>'usage_date')::date<c.usage_month or (v->>'usage_date')::date>=(c.usage_month+interval '1 month')::date or (v->>'usage_date')::date>public.expense_today() then raise check_violation; end if;
  if nullif(v->>'attachment_id','') is not null and not exists(select 1 from public.expense_attachment where id=nullif(v->>'attachment_id','')::uuid and claim_id=p_claim and ready) then raise insufficient_privilege; end if;
  -- 행별 신규 프로젝트 선택은 금지. 기존 연결은 동일 값만 보존한다.
  select * into prior from public.expense_item where id=target and claim_id=p_claim;
  if nullif(v->>'project_id','')::uuid is distinct from prior.project_id then raise check_violation using message='USE_SET_PROJECT';end if;
  card_id:=nullif(v->>'payment_card_id','')::uuid; card_label:=null;
  -- Compatibility writer omits the new field: retain its existing card, unless cash is selected.
  if not (v ? 'payment_card_id') and v->>'payment_method'='PERSONAL_CARD' then
   select payment_card_id into card_id from public.expense_item where id=target and claim_id=p_claim;
  end if;
  if card_id is not null then
   -- Row lock serializes deactivation/edit with expense saves; never trust a client label.
   select * into card from public.expense_payment_card where id=card_id for share;
   if card.id is null or card.employee_id<>c.employee_id or not card.active or v->>'payment_method' is distinct from 'PERSONAL_CARD' then
    raise insufficient_privilege using message='PAYMENT_CARD_UNAVAILABLE';
   end if;
   select payment_card_label into card_label from public.expense_item where id=target and claim_id=p_claim and payment_card_id=card_id;
   card_label:=coalesce(card_label,card.issuer||' · '||card.nickname||' · '||card.last4);
  end if;
  amount_value:=(v->>'amount')::bigint;
  if type_value in ('FUEL','TOLL') and not coalesce((v->>'legacy_summary')::boolean,false) then amount_value:=(v->'vehicle'->>'one_way_amount')::bigint*(v->'vehicle'->>'trip_count')::int; end if;
  raw_value:=amount_value;
  -- 신규/변경 유류·전기 충전 청구만 10원 미만 절사. 기존 지급/원본은 소급 변환하지 않는다.
  if type_value='FUEL' and not (prior.id is not null and prior.expense_type='FUEL' and prior.amount=(v->>'amount')::bigint and coalesce(prior.raw_amount,prior.amount)=raw_value) then
   amount_value:=(raw_value/10)*10;
   if amount_value<10 or (v->>'amount')::numeric<>amount_value then raise check_violation using message='FUEL_TEN_WON';end if;
  end if;
  if coalesce((v->>'legacy_summary')::boolean,false) and (coalesce(v->>'import_origin','') not like '지출결의서!%' or nullif(v->>'import_filename','') is null) then raise check_violation; end if;
  if expected=0 then
   insert into public.expense_item(id,claim_id,usage_date,expense_type,merchant,description,account_category,amount,evidence_type,payment_method,payment_card_id,payment_card_label,project_id,trip_context,notes,attachment_id,legacy_summary,import_filename,import_origin,imported_at)
   values(target,p_claim,(v->>'usage_date')::date,type_value,v->>'merchant',v->>'description',v->>'account_category',amount_value,v->>'evidence_type',v->>'payment_method',card_id,card_label,nullif(v->>'project_id','')::uuid,coalesce(v->>'trip_context',''),coalesce(v->>'notes',''),nullif(v->>'attachment_id','')::uuid,coalesce((v->>'legacy_summary')::boolean,false),v->>'import_filename',v->>'import_origin',case when v->>'import_filename' is not null then now() end);
  else
   update public.expense_item set usage_date=(v->>'usage_date')::date,expense_type=type_value,merchant=v->>'merchant',description=v->>'description',account_category=v->>'account_category',amount=amount_value,evidence_type=v->>'evidence_type',payment_method=v->>'payment_method',payment_card_id=card_id,payment_card_label=card_label,project_id=nullif(v->>'project_id','')::uuid,trip_context=coalesce(v->>'trip_context',''),notes=coalesce(v->>'notes',''),attachment_id=nullif(v->>'attachment_id','')::uuid,legacy_summary=coalesce((v->>'legacy_summary')::boolean,false),version=version+1,updated_at=now() where id=target and claim_id=p_claim and version=expected;
   if not found then raise serialization_failure; end if;
   delete from public.expense_attendee where item_id=target;
   delete from public.vehicle_travel_detail where item_id=target;
  end if;
  if type_value in ('FUEL','TOLL') and not coalesce((v->>'legacy_summary')::boolean,false) then
   insert into public.vehicle_travel_detail(item_id,kind,project_or_trip_name,origin,destination,one_way_amount,trip_count) values(target,type_value,v->'vehicle'->>'project_or_trip_name',v->'vehicle'->>'origin',v->'vehicle'->>'destination',(v->'vehicle'->>'one_way_amount')::int,(v->'vehicle'->>'trip_count')::int);
  end if;
  update public.expense_item set raw_amount=case when prior.id is not null and prior.amount=amount_value and prior.raw_amount is null then null else raw_value end where id=target;
  if type_value='DINING' then
   if jsonb_typeof(v->'attendees') is distinct from 'array' or jsonb_array_length(v->'attendees')=0 then raise check_violation; end if;
   allocation:=0;
   for a in select value from jsonb_array_elements(v->'attendees') loop
    if not exists(select 1 from public.employee where id=(a->>'employee_id')::uuid and employment_status='ACTIVE') then raise check_violation; end if;
    if coalesce((select sum(ea.allocated_amount) from public.expense_attendee ea join public.expense_item i on i.id=ea.item_id join public.expense_claim ec on ec.id=i.claim_id where ea.employee_id=(a->>'employee_id')::uuid and ec.usage_month=c.usage_month),0)+(a->>'allocated_amount')::int>30000 then raise check_violation using message='DINING_ALLOWANCE'; end if;
    insert into public.expense_attendee values(target,(a->>'employee_id')::uuid,(a->>'allocated_amount')::int);
    allocation:=allocation+(a->>'allocated_amount')::int;
   end loop;
   if allocation>amount_value then raise check_violation; end if;
  end if;
 end loop;
 update public.expense_claim set late_reason=p_reason,version=version+1,updated_at=now() where id=p_claim;
 insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'SAVE_ITEMS','expense_claim',p_claim);
end; $$;

-- 기존 Grid RPC를 재사용하므로 삭제/중복/동시 변경 및 월별 첨부 정책을 그대로 따른다.
create function public.save_expense_set(p_claim uuid,p_month date,p_version int,p_items jsonb,p_deleted jsonb,p_reason text,p_related boolean,p_project uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid; c public.expense_claim;
begin
 if public.current_employee_id() is null then raise insufficient_privilege;end if;
 if p_related is null or p_related is distinct from (p_project is not null) then raise check_violation using message='SET_PROJECT_REQUIRED';end if;
 perform pg_advisory_xact_lock(510005);
 if p_claim is not null then
  select * into c from public.expense_claim where id=p_claim for update;
  if not public.expense_editable(p_claim) then raise insufficient_privilege;end if;
 end if;
 if p_project is not null and (c.id is null or c.project_id is distinct from p_project) and not exists(select 1 from public.project where id=p_project and catalog_visible) then raise check_violation using message='PROJECT_UNAVAILABLE';end if;
 target:=public.save_expense_grid(p_claim,p_month,p_version,p_items,p_deleted,p_reason);
 update public.expense_claim set project_related=p_related,project_id=p_project where id=target;
 if c.id is null or c.project_id is distinct from p_project then insert into public.audit_log(actor_id,action,entity_type,entity_id) values(auth.uid(),'SET_PROJECT','expense_claim',target);end if;
 return target;
end;$$;
revoke all on function public.save_expense_set(uuid,date,int,jsonb,jsonb,text,boolean,uuid) from public,anon;
grant execute on function public.save_expense_set(uuid,date,int,jsonb,jsonb,text,boolean,uuid) to authenticated;

-- 관리자도 대상 직원의 투입기간만 판정 결과로 받는다. 기간/타인 계약정보는 반환하지 않는다.
create function public.expense_assignment_status(p_claim uuid) returns table(item_id uuid,status text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.expense_claim c where c.id=p_claim and (c.employee_id=public.current_employee_id() or public.has_app_capability('EXPENSE_MANAGE'))) then raise insufficient_privilege;end if;
 return query select i.id,case when coalesce(i.project_id,c.project_id) is null then 'UNKNOWN' when exists(select 1 from public.project_assignment a where a.employee_id=c.employee_id and a.project_id=coalesce(i.project_id,c.project_id) and i.usage_date between a.start_date and a.end_date) then 'ASSIGNED' else 'OUTSIDE' end
 from public.expense_item i join public.expense_claim c on c.id=i.claim_id where c.id=p_claim;
end;$$;
revoke all on function public.expense_assignment_status(uuid) from public,anon;
grant execute on function public.expense_assignment_status(uuid) to authenticated;

-- 계약 금액은 숫자로 저장하되 기존 소수 원본과 null을 보존. M/M은 이번 변경 대상이 아니다.
alter table public.project_contract drop constraint project_contract_amount_check;
alter table public.project_contract alter column amount type numeric using amount::numeric;
alter table public.project_contract add constraint project_contract_amount_check check(amount between 0 and 999999999999.99 and scale(amount)<=2);
alter table public.assignment_month drop constraint assignment_month_amount_check;
alter table public.assignment_month alter column amount type numeric using amount::numeric;
alter table public.assignment_month add constraint assignment_month_amount_check check(amount between 0 and 999999999999.99 and scale(amount)<=2);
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
   insert into public.project_contract(id,project_id,title,contract_date,amount,currency,vat,verification,reference,start_date,end_date) values(rid,p_project,r->>'title',nullif(r->>'contract_date','')::date,nullif(r->>'amount','')::numeric,nullif(r->>'currency',''),r->>'vat',r->>'verification',nullif(r->>'reference',''),nullif(r->>'start_date','')::date,nullif(r->>'end_date','')::date);
  else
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

commit;
