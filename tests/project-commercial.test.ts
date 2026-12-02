/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:crypto, exceljs, ./project-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import ExcelJS from 'exceljs';
import {projectDatabase,projectId,assignmentId,secondProjectId} from './project-fixture';
import {asUser} from './domain-fixture';
import {contractSummary,validateCommercial,sumAmounts,type ContractRow,type MonthRow} from '../src/lib/projects/commercial';
import {commercialWorkbook,previewCommercialWorkbook} from '../src/lib/projects/commercial-excel';
/** contract: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
const contract=(patch:Partial<ContractRow>={}):ContractRow=>({id:randomUUID(),version:0,title:'합성 계약',contract_date:'2026-11-30',amount:'100.25',currency:'KRW',vat:'EXCLUDED',verification:'VERIFIED',reference:'합성 확인 근거',...patch});
/** month: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
const month=(patch:Partial<MonthRow>={}):MonthRow=>({id:randomUUID(),version:0,assignment_id:assignmentId,month:'2026-06-01',mm:'0.125',amount:null,currency:null,vat:'UNKNOWN',reference:null,...patch});
/** dbFixture: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
async function dbFixture(){const db=await projectDatabase();await db.exec(`create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,metadata jsonb);alter table storage.objects enable row level security;grant usage on schema storage to authenticated,anon;grant select,insert,update,delete on storage.objects to authenticated,anon;`);for(const path of ['20261130023630_project_career_access.sql','20261130023814_project_commercial_workspace.sql','20261130031901_project_document_verified_finalize.sql'])await db.exec(readFileSync('supabase/migrations/'+path,'utf8'));return db;}
test('commercial nullable values, exact sums and year grouping never infer revenue or combine currency/VAT',()=>{
 assert.equal(sumAmounts(['0.1','0.2',null,'999999999999.99']),'1000000000000.29');
 const rows=[contract({project_id:projectId}),contract({project_id:projectId,currency:'USD'}),contract({project_id:secondProjectId,vat:'INCLUDED'}),contract({project_id:projectId,verification:'HISTORICAL'}),contract({contract_date:null}),contract({contract_date:'2025-11-30'})];
 const summary=contractSummary(rows,'2026');assert.equal(summary.projectCount,2);assert.equal(summary.contractCount,4);assert.equal(summary.groups.length,4);assert.equal(summary.unknownDate,1);
 assert.equal(validateCommercial([contract({amount:null,currency:null,verification:'UNKNOWN'})],[month()]).months[0].amount,null);
 for(const patch of [{amount:'NaN'},{amount:'1e3'},{amount:'-1'},{amount:'1.234'},{amount:'1',currency:null},{verification:'VERIFIED',reference:null},{contract_date:'2026-02-30'}])assert.throws(()=>validateCommercial([contract(patch as Partial<ContractRow>)],[]));
 const m=month();assert.throws(()=>validateCommercial([],[m,{...m,id:randomUUID()}]));
});
test('official Excel roundtrip retains exact amounts, nulls and IDs; preview rejects formulas and invalid headers',async()=>{
 const c=contract({amount:'999999999999.99',version:1}),m=month();const bytes=await commercialWorkbook([c],[m],[{id:assignmentId,label:'합성 직원 · 역할'}]);const result=await previewCommercialWorkbook(bytes,randomUUID);assert.deepEqual(result,{contracts:[c],months:[m]});
 const book=new ExcelJS.Workbook();await book.xlsx.load(bytes as never);book.getWorksheet('계약')!.getCell('E2').value={formula:'1+2',result:3};await assert.rejects(previewCommercialWorkbook(Buffer.from(await book.xlsx.writeBuffer()),randomUUID),/수식/);
 book.getWorksheet('계약')!.getCell('A1').value='이름';await assert.rejects(previewCommercialWorkbook(Buffer.from(await book.xlsx.writeBuffer()),randomUUID),/열 순서/);
});
test('CEO only commercial RLS/RPC/storage denies ADMIN/private HR/team/specialists/anon direct paths',async()=>{
 const db=await dbFixture();try{const c=contract();await asUser(db,'ceo',tx=>tx.query('select save_project_commercial($1,$2,$3)',[projectId,JSON.stringify([c]),'[]']));
 for(const user of ['employee','leader','admin','designated','expense','it','division','inactive','unprovisioned']){
 for(const table of ['project_contract','assignment_month','project_contract_document','project_commercial_event','project_commercial_revision'])assert.equal((await asUser(db,user,tx=>tx.query(`select * from ${table}`))).rows.length,0);
 await assert.rejects(asUser(db,user,tx=>tx.query('select save_project_commercial($1,$2,$3)',[projectId,JSON.stringify([contract()]),'[]'])));
 await assert.rejects(asUser(db,user,tx=>tx.query('select archive_project($1,1,true)',[projectId])));
 await assert.rejects(asUser(db,user,tx=>tx.query("select reserve_project_document($1,$2,'test.pdf','application/pdf',12,$3)",[randomUUID(),c.id,'a'.repeat(64)])));
 await assert.rejects(asUser(db,user,tx=>tx.query('select access_project_document($1)',[randomUUID()])));
 }
 for(const user of ['employee','ceo'])await assert.rejects(asUser(db,user,tx=>tx.query("insert into storage.objects(bucket_id,name) values('project-contract-documents','forged')")));
 await assert.rejects(db.transaction(async tx=>{await tx.exec('set local role anon');await tx.query('select save_project_commercial($1,$2,$3)',[projectId,'[]','[]']);}));
 await assert.rejects(asUser(db,'ceo',tx=>tx.query("update project_contract set amount='1'")));
 }finally{await db.close();}
});
test('bulk commercial writes atomic and version checked, retain snapshots/history and reject forged project/month',async()=>{
 const db=await dbFixture();try{const c=contract(),m=month();const save=(p:string,cs:ContractRow[],ms:MonthRow[])=>asUser(db,'ceo',tx=>tx.query('select save_project_commercial($1,$2,$3)',[p,JSON.stringify(cs),JSON.stringify(ms)]));
 await assert.rejects(save(projectId,[contract({reference:null})],[]));await save(projectId,[c],[m]);await save(projectId,[{...c,version:1,amount:'200.10'}],[{...m,version:1,mm:'0.25'}]);
 assert.equal((await db.query('select * from project_commercial_revision')).rows.length,4);
 await assert.rejects(save(projectId,[{...c,version:1}],[]));
 const fresh=contract();await assert.rejects(save(projectId,[fresh],[month({month:'2026-07-01'})]));assert.equal((await db.query('select * from project_contract where id=$1',[fresh.id])).rows.length,0);
 await assert.rejects(save(secondProjectId,[{...c,version:2}],[]));await assert.rejects(save(secondProjectId,[],[month()]));
 await assert.rejects(save(projectId,[],[month()]));
 await assert.rejects(db.query("update project_assignment set end_date='2026-05-31' where id=$1",[assignmentId]));
 await asUser(db,'ceo',tx=>tx.query('select archive_project($1,1,true)',[projectId]));await assert.rejects(save(projectId,[contract()],[]));assert.equal((await asUser(db,'employee',tx=>tx.query('select * from project_catalog() where id=$1',[projectId]))).rows.length,1);
 await assert.rejects(asUser(db,'ceo',tx=>tx.query("select delete_project_record('assignment',$1,1)",[assignmentId])));
 }finally{await db.close();}
});
test('document versions immutable and ready only after upload; replay creates no duplicate events',async()=>{
 const db=await dbFixture();try{const c=contract();await asUser(db,'ceo',tx=>tx.query('select save_project_commercial($1,$2,$3)',[projectId,JSON.stringify([c]),'[]']));
 const finish=(id:string,hash='a'.repeat(64),size=12,mime='application/pdf')=>db.transaction(async tx=>{await tx.exec('set local role service_role');return tx.query('select finish_project_document($1,$2,$3,$4)',[id,hash,size,mime]);});
 const ids=[randomUUID(),randomUUID()];for(const id of ids){
 await asUser(db,'ceo',tx=>tx.query("select reserve_project_document($1,$2,'test.pdf','application/pdf',12,$3)",[id,c.id,'a'.repeat(64)]));
 for(const user of ['ceo','admin','employee','inactive'])await assert.rejects(asUser(db,user,tx=>tx.query('select finish_project_document($1,$2,12,$3)',[id,'a'.repeat(64),'application/pdf'])),{code:'42501'});
 await assert.rejects(asUser(db,'ceo',tx=>tx.query('select finish_project_document($1)',[id])),{code:'42883'});
 await assert.rejects(finish(id));
 await db.query("insert into storage.objects(bucket_id,name,metadata) values('project-contract-documents',$1,$2)",[`${c.id}/${id}`,{size:13,mimetype:'application/pdf'}]);
 await assert.rejects(finish(id));
 await db.query("update storage.objects set metadata=$2 where name=$1",[`${c.id}/${id}`,{size:12,mimetype:'image/png'}]);await assert.rejects(finish(id));
 await db.query("update storage.objects set metadata=$2 where name=$1",[`${c.id}/${id}`,{size:12,mimetype:'application/pdf'}]);
 await assert.rejects(finish(id,'b'.repeat(64)));await assert.rejects(finish(id,undefined,13));await assert.rejects(finish(id,undefined,12,'image/png'));
 assert.equal((await db.query<{ready:boolean}>('select ready from project_contract_document where id=$1',[id])).rows[0].ready,false);
 await finish(id);await finish(id);
 }
 assert.equal((await db.query<{v:boolean}>("select has_function_privilege('anon','finish_project_document(uuid,text,integer,text)','execute') v")).rows[0].v,false);
 assert.deepEqual((await db.query<{version:number}>('select version from project_contract_document order by version')).rows.map(d=>d.version),[1,2]);assert.equal((await db.query("select * from project_commercial_event where action='DOCUMENT_READY'")).rows.length,2);
 await assert.rejects(asUser(db,'ceo',tx=>tx.query("update project_contract_document set sha256=$1 where id=$2",['b'.repeat(64),ids[0]])));
 await assert.rejects(asUser(db,'ceo',tx=>tx.query("select reserve_project_document($1,$2,'test.pdf','application/pdf',4194305,$3)",[randomUUID(),c.id,'a'.repeat(64)])));
 assert.equal((await asUser(db,'ceo',tx=>tx.query('select * from storage.objects'))).rows.length,0);
 }finally{await db.close();}
});
