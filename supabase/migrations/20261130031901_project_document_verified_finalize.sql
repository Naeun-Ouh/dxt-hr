begin;
-- Reuse the HR document trusted-adapter boundary. Browser JWTs can reserve,
-- but only the server that re-read and validated the stored bytes may finalize.
drop function public.finish_project_document(uuid);
create function public.finish_project_document(p_id uuid,p_sha256 text,p_size integer,p_mime text) returns void language plpgsql security definer set search_path='' as $$
declare d public.project_contract_document; pid uuid;
begin
 select * into d from public.project_contract_document where id=p_id for update;
 if not found then raise insufficient_privilege; end if;
 if p_sha256 is distinct from d.sha256 or p_size is distinct from d.byte_size or p_mime is distinct from d.mime_type then
  raise check_violation using message='Verified bytes do not match reservation';
 end if;
 if d.ready then return; end if;
 if not exists(select 1 from storage.objects where bucket_id='project-contract-documents' and name=d.storage_path
 and (metadata->>'size')::bigint=d.byte_size and metadata->>'mimetype'=d.mime_type) then
  raise check_violation using message='Verified object required';
 end if;
 update public.project_contract_document set ready=true where id=p_id;
 select project_id into pid from public.project_contract where id=d.contract_id;
 insert into public.project_commercial_event(project_id,entity_id,action,actor_id) values(pid,p_id,'DOCUMENT_READY',d.uploaded_by);
end; $$;
revoke all on function public.finish_project_document(uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.finish_project_document(uuid,text,integer,text) to service_role;
commit;
