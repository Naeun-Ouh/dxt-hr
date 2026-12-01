/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:crypto, ./legacy-expense-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {legacyExpenseDatabase,legacyBatch,legacyRecord} from './legacy-expense-fixture';
import {asUser,personId} from './domain-fixture';
import {projectId,secondProjectId} from './project-fixture';
import {validateCommercial} from '../src/lib/projects/commercial';
import {commercialWorkbook,previewCommercialWorkbook} from '../src/lib/projects/commercial-excel';
/** fixture: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function fixture(){const db=await legacyExpenseDatabase();for(const name of ['20261130023630_project_career_access.sql','20261130023712_independent_career_profiles.sql','20261130023814_project_commercial_workspace.sql','20261130031901_project_document_verified_finalize.sql','202612010001_master_review_crud.sql'])await db.exec(readFileSync('supabase/migrations/'+name,'utf8'));return db;}
/** contract: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
const contract=()=>({id:randomUUID(),version:0,title:'Synthetic agreement',contract_date:null,amount:null,currency:null,vat:'UNKNOWN' as const,verification:'UNKNOWN' as const,reference:null,start_date:'2026-01-01',end_date:'2026-12-31'});
test('contract periods preserve unknown money, old payload compatibility, revision evidence and CEO-only writes',async()=>{
 const db=await fixture();try{
 const c=contract();const save=(row:object,role='ceo')=>asUser(db,role,tx=>tx.query('select save_project_commercial($1,$2,$3)',[projectId,JSON.stringify([row]),'[]']));
 for(const role of ['employee','leader','admin','expense','it','inactive'])await assert.rejects(save(c,role),{code:'42501'});
 await assert.rejects(save({...c,end_date:'2025-01-01'}),{code:'23514'});await save(c);
 const {start_date:_,end_date:__,...old}=c;void _;void __;await save({...old,version:1});
 const row=(await db.query<{start_date:string;end_date:string;amount:null}>('select start_date::text,end_date::text,amount from project_contract where id=$1',[c.id])).rows[0];assert.deepEqual(row,{start_date:c.start_date,end_date:c.end_date,amount:null});
 assert.equal((await db.query('select * from project_commercial_revision')).rows.length,2);
 await assert.rejects(save({...c,version:1}),{code:'40001'});
 const bytes=await commercialWorkbook([c],[],[]);assert.deepEqual((await previewCommercialWorkbook(bytes,randomUUID)).contracts,[c]);
 assert.throws(()=>validateCommercial([{...c,end_date:'2025-01-01'}],[]));
 }finally{await db.close();}
});
test('catalog publication is CEO-only, preserves existing personal history, rejects forged unpublished project selection',async()=>{
 const db=await fixture();try{
 for(const role of ['employee','leader','admin','expense','it','inactive'])await assert.rejects(asUser(db,role,tx=>tx.query('select set_project_catalog_visibility($1,1,false)',[secondProjectId])),{code:'42501'});
 await asUser(db,'ceo',tx=>tx.query('select set_project_catalog_visibility($1,1,false)',[secondProjectId]));
 assert.equal((await asUser(db,'employee',tx=>tx.query('select * from project_catalog() where id=$1',[secondProjectId]))).rows.length,0);
 await assert.rejects(asUser(db,'employee',tx=>tx.query('select save_career($1,$2,0)',[randomUUID(),{project_id:secondProjectId,source_kind:'DXT',start_date:'2020-01-01',end_date:'2020-02-01',skills:[]}])));
 await assert.rejects(asUser(db,'ceo',tx=>tx.query('select set_project_catalog_visibility($1,1,true)',[secondProjectId])),{code:'40001'});
 await asUser(db,'ceo',tx=>tx.query('select set_project_catalog_visibility($1,2,true)',[secondProjectId]));
 const cid=randomUUID();await asUser(db,'employee',tx=>tx.query('select save_career($1,$2,0)',[cid,{project_id:secondProjectId,source_kind:'DXT',start_date:'2020-01-01',end_date:'2020-02-01',skills:[]}]));
 await asUser(db,'ceo',tx=>tx.query('select set_project_catalog_visibility($1,3,false)',[secondProjectId]));
 assert.equal((await asUser(db,'employee',tx=>tx.query('select * from project_catalog() where id=$1',[secondProjectId]))).rows.length,1);
 assert.equal((await db.query('select * from career where id=$1',[cid])).rows.length,1);
 }finally{await db.close();}
});
test('CEO legacy mapping corrections retain source and money, append audit, replay safely and preserve rollback boundary',async()=>{
 const db=await fixture();try{
 await db.query('select apply_expense_migration($1,$2,$3,$4,$5)',[legacyBatch,'c'.repeat(64),'d'.repeat(64),'TEST synthetic only',JSON.stringify([legacyRecord])]);
 const before=(await db.query<{id:string;amount:number;legacy_source:unknown}>('select id,amount,legacy_source from expense_item where legacy_source is not null')).rows[0];
 const map=(role:string,project=projectId,expected:string|null=null)=>asUser(db,role,tx=>tx.query('select review_legacy_expense_project($1,$2,$3,$4)',[before.id,project,expected,'Synthetic reviewed evidence']));
 for(const role of ['employee','leader','admin','expense','it','inactive']){await assert.rejects(map(role),{code:'42501'});assert.equal((await asUser(db,role,tx=>tx.query('select * from expense_migration_project_event'))).rows.length,0);}
 await map('ceo');await map('ceo');assert.equal((await db.query('select * from expense_migration_project_event')).rows.length,1);
 await assert.rejects(map('ceo',secondProjectId),{code:'40001'});await map('ceo',secondProjectId,projectId);
 assert.deepEqual((await db.query('select id,amount,legacy_source from expense_item where id=$1',[before.id])).rows,[before]);
 const events=(await asUser(db,'ceo',tx=>tx.query<{previous_project_id:string|null;actor_id:string|null}>('select * from expense_migration_project_event order by recorded_at'))).rows;assert.equal(events.length,2);assert.equal(events[1].previous_project_id,projectId);assert.ok(events[1].actor_id);
 await assert.rejects(asUser(db,'ceo',tx=>tx.query('delete from expense_migration_project_event')),{code:'42501'});
 await db.query('select rollback_expense_migration($1)',[legacyBatch]);assert.equal((await db.query('select * from expense_migration_project_event')).rows.length,2);
 }finally{await db.close();}
});
test('organization responsibility uses existing management permission, records before/after, does not grant roles',async()=>{
 const db=await fixture();try{
 const org=(await db.query<{id:string}>('select id from organization limit 1')).rows[0].id;
 const roles=(await db.query('select * from employee_role order by employee_id,role')).rows;
 for(const role of ['employee','leader','expense','it']){const r=await asUser(db,role,tx=>tx.query('update organization set responsible_employee_id=$1,responsible_since=$2 where id=$3 returning id',[personId,'2026-11-30',org]));assert.equal(r.rows.length,0);}
 await asUser(db,'ceo',tx=>tx.query('update organization set responsible_employee_id=$1,responsible_since=$2 where id=$3',[personId,'2026-11-30',org]));
 await assert.rejects(asUser(db,'ceo',tx=>tx.query('update organization set responsible_since=null where id=$1',[org])),{code:'23514'});
 assert.deepEqual((await db.query('select * from employee_role order by employee_id,role')).rows,roles);
 assert.equal((await db.query("select * from audit_log where action='RESPONSIBILITY_CHANGE' and entity_id=$1",[org])).rows.length,1);
 }finally{await db.close();}
});
