begin;
alter table public.project add column archived_at timestamptz;
create table public.project_contract (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.project(id),
 title text not null check(length(trim(title)) between 1 and 200), contract_date date check(contract_date between '1900-01-01' and '9999-12-31'),
 amount text check(amount ~ '^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$'), currency text check(currency ~ '^[A-Z]{3}$'),
 vat text not null default 'UNKNOWN' check(vat in ('INCLUDED','EXCLUDED','EXEMPT','UNKNOWN')),
 verification text not null default 'UNKNOWN' check(verification in ('VERIFIED','UNKNOWN','HISTORICAL')),
 reference text check(length(reference)<=1000), version integer not null default 1 check(version>0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(amount is null or currency is not null), check(verification<>'VERIFIED' or (amount is not null and vat<>'UNKNOWN' and coalesce(length(trim(reference)),0)>0))
);
create index project_contract_project on public.project_contract(project_id,contract_date,id);
create table public.assignment_month (
 id uuid primary key default gen_random_uuid(), assignment_id uuid not null references public.project_assignment(id),
 month date not null check(extract(day from month)=1 and month between '1900-01-01' and '9999-12-01'), mm text check(mm ~ '^(0|[1-9][0-9]{0,3})(\.[0-9]{1,4})?$'),
 amount text check(amount ~ '^(0|[1-9][0-9]{0,11})(\.[0-9]{1,2})?$'), currency text check(currency ~ '^[A-Z]{3}$'),
 vat text not null default 'UNKNOWN' check(vat in ('INCLUDED','EXCLUDED','EXEMPT','UNKNOWN')),
 reference text check(length(reference)<=1000), version integer not null default 1 check(version>0), updated_at timestamptz not null default now(),
 unique(assignment_id,month), check(amount is null or currency is not null)
);
create table public.project_contract_document (
 id uuid primary key, contract_id uuid not null references public.project_contract(id), version integer not null check(version>0),
 filename text not null check(length(filename) between 1 and 200 and filename !~ '[\x00-\x1f/\\]'),
 mime_type text not null check(mime_type in ('application/pdf','image/png','image/jpeg')),
 byte_size integer not null check(byte_size between 1 and 4194304), sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 storage_path text not null unique, ready boolean not null default false,
 uploaded_by uuid not null references auth.users(id), uploaded_at timestamptz not null default now(),
 unique(contract_id,version), check(storage_path=contract_id::text||'/'||id::text)
);
create table public.project_commercial_event (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.project(id), entity_id uuid not null,
 action text not null, actor_id uuid not null references auth.users(id), occurred_at timestamptz not null default now()
);
create table public.project_commercial_revision (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.project(id),
 entity_id uuid not null, kind text not null check(kind in ('CONTRACT','MONTH')), version integer not null,
 snapshot jsonb not null, created_at timestamptz not null default now(), actor_id uuid not null references auth.users(id),
 unique(entity_id,kind,version)
);
alter table public.project_commercial_revision enable row level security;
revoke all on public.project_commercial_revision from public,anon,authenticated;
grant select on public.project_commercial_revision to authenticated;
create policy commercial_revision_ceo on public.project_commercial_revision for select to authenticated using(public.has_app_capability('PROJECT_MANAGE'));
-- Assignment corrections cannot silently strand existing monthly source rows.
create function public.assignment_month_integrity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.assignment_month m where m.assignment_id=NEW.id and (NEW.start_date>=m.month+interval '1 month' or NEW.end_date<m.month)) then raise check_violation using message='Monthly history outside assignment range'; end if;
 return NEW;
end; $$;
create trigger assignment_month_integrity before update on public.project_assignment for each row execute function public.assignment_month_integrity();
revoke all on function public.assignment_month_integrity() from public,anon,authenticated;
create index project_commercial_event_project on public.project_commercial_event(project_id,occurred_at,id);
alter table public.project_contract enable row level security;
alter table public.assignment_month enable row level security;
alter table public.project_contract_document enable row level security;
alter table public.project_commercial_event enable row level security;
revoke all on public.project_contract,public.assignment_month,public.project_contract_document,public.project_commercial_event from public,anon,authenticated;
grant select on public.project_contract,public.assignment_month,public.project_contract_document,public.project_commercial_event to authenticated;
create policy contract_ceo on public.project_contract for select to authenticated using(public.has_app_capability('PROJECT_MANAGE'));
create policy month_ceo on public.assignment_month for select to authenticated using(public.has_app_capability('PROJECT_MANAGE'));
create policy document_ceo on public.project_contract_document for select to authenticated using(public.has_app_capability('PROJECT_MANAGE'));
create policy commercial_event_ceo on public.project_commercial_event for select to authenticated using(public.has_app_capability('PROJECT_MANAGE'));
-- One project lock serializes checked commercial mutations; no deletes or inferred amounts.
create function public.save_project_commercial(p_project uuid,p_contracts jsonb,p_months jsonb) returns void language plpgsql security definer set search_path='' as $$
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
   insert into public.project_contract(id,project_id,title,contract_date,amount,currency,vat,verification,reference) values(rid,p_project,r->>'title',nullif(r->>'contract_date','')::date,nullif(r->>'amount',''),nullif(r->>'currency',''),r->>'vat',r->>'verification',nullif(r->>'reference',''));
  else
   update public.project_contract set title=r->>'title',contract_date=nullif(r->>'contract_date','')::date,amount=nullif(r->>'amount',''),currency=nullif(r->>'currency',''),vat=r->>'vat',verification=r->>'verification',reference=nullif(r->>'reference',''),version=version+1,updated_at=now() where id=rid and project_id=p_project and version=ver;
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
create function public.archive_project(p_id uuid,p_version integer,p_archived boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.has_app_capability('PROJECT_MANAGE') then raise insufficient_privilege; end if;
 update public.project set archived_at=case when p_archived then now() else null end,version=version+1 where id=p_id and version=p_version;
 if not found then raise serialization_failure; end if;
 insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(p_id,p_id,case when p_archived then 'ARCHIVE' else 'RESTORE' end,auth.uid());
end; $$;
create function public.reserve_project_document(p_id uuid,p_contract uuid,p_filename text,p_mime text,p_size integer,p_sha256 text) returns text language plpgsql security definer set search_path='' as $$
declare pid uuid; v integer; path text;
begin
 if not public.has_app_capability('PROJECT_MANAGE') then raise insufficient_privilege; end if;
 select project_id into pid from public.project_contract where id=p_contract;
 perform 1 from public.project where id=pid and archived_at is null for update;
 if not found then raise insufficient_privilege; end if;
 select coalesce(max(version),0)+1 into v from public.project_contract_document where contract_id=p_contract;
 path:=p_contract::text||'/'||p_id::text;
 insert into public.project_contract_document(id,contract_id,version,filename,mime_type,byte_size,sha256,storage_path,uploaded_by) values(p_id,p_contract,v,p_filename,p_mime,p_size,p_sha256,path,auth.uid());
 insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(pid,p_id,'DOCUMENT_RESERVED',auth.uid());
 return path;
end; $$;
create function public.finish_project_document(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare d public.project_contract_document; pid uuid;
begin
 if not public.has_app_capability('PROJECT_MANAGE') then raise insufficient_privilege; end if;
 select * into d from public.project_contract_document where id=p_id for update;
 if d.id is null then raise insufficient_privilege; end if;
 if d.ready then return; end if;
 if not exists(select 1 from storage.objects where bucket_id='project-contract-documents' and name=d.storage_path) then raise check_violation using message='Uploaded object required'; end if;
 update public.project_contract_document set ready=true where id=p_id;
 select project_id into pid from public.project_contract where id=d.contract_id;
 insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(pid,p_id,'DOCUMENT_READY',auth.uid());
end; $$;
create function public.access_project_document(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare pid uuid;
begin
 if not public.has_app_capability('PROJECT_MANAGE') then raise insufficient_privilege; end if;
 select c.project_id into pid from public.project_contract_document d join public.project_contract c on c.id=d.contract_id where d.id=p_id and d.ready;
 if pid is null then raise insufficient_privilege; end if;
 insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(pid,p_id,'DOCUMENT_DOWNLOAD',auth.uid());
end; $$;
revoke all on function public.save_project_commercial(uuid,jsonb,jsonb),public.archive_project(uuid,integer,boolean),public.reserve_project_document(uuid,uuid,text,text,integer,text),public.finish_project_document(uuid),public.access_project_document(uuid) from public,anon;
grant execute on function public.save_project_commercial(uuid,jsonb,jsonb),public.archive_project(uuid,integer,boolean),public.reserve_project_document(uuid,uuid,text,text,integer,text),public.finish_project_document(uuid),public.access_project_document(uuid) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('project-contract-documents','project-contract-documents',false,4194304,array['application/pdf','image/png','image/jpeg']);
-- No authenticated/anonymous Storage policies. Server rechecks CEO before private adapter access.
commit;
