/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, ./legacy-expense-fixture, ./domain-fixture, ./expense-fixture, ,JSON.stringify(records)]);
test(.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {legacyExpenseDatabase,legacyBatch,legacyRecord} from './legacy-expense-fixture';
import {asUser} from './domain-fixture';
import {claimId} from './expense-fixture';
/** apply: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
const apply=(db:Awaited<ReturnType<typeof legacyExpenseDatabase>>,records:unknown[]=[legacyRecord])=>db.query('select apply_expense_migration($1,$2,$3,$4,$5) result',[legacyBatch,'c'.repeat(64),'d'.repeat(64),'TEST approved disposable import',JSON.stringify(records)]);
test('legacy apply/replay preserves exact monthly date, unverified status, no payment or receipts; scoped read and rollback',async()=>{
 const db=await legacyExpenseDatabase();try{
 const before=(await db.query('select to_jsonb(c) v from expense_claim c order by id')).rows;
 await apply(db);await apply(db);
 await assert.rejects(db.query('select apply_expense_migration($1,$2,$3,$4,$5)',[legacyBatch,'f'.repeat(64),'d'.repeat(64),'different source',JSON.stringify([legacyRecord])]),/BATCH_CONFLICT/);
 for(const role of ['anon','service_role'])await assert.rejects(db.transaction(async tx=>{await tx.exec('set local role '+role);await tx.query('select rollback_expense_migration($1)',[legacyBatch]);}));
 const c=(await db.query<{id:string}>('select id from expense_claim where migration_batch_id=$1',[legacyBatch])).rows[0];
 assert.equal((await db.query('select * from expense_item where claim_id=$1',[c.id])).rows.length,1);
 assert.deepEqual((await db.query('select status,submitted_at,payment_date,locked_at from expense_claim where id=$1',[c.id])).rows,[{status:'LEGACY',submitted_at:null,payment_date:null,locked_at:null}]);
 assert.deepEqual((await db.query('select usage_date,payment_method,evidence_type,attachment_id from expense_item where claim_id=$1',[c.id])).rows,[{usage_date:null,payment_method:null,evidence_type:null,attachment_id:null}]);
 for(const role of ['leader','it','division'])assert.equal((await asUser(db,role,tx=>tx.query('select * from expense_item where claim_id=$1',[c.id]))).rows.length,0);
 assert.equal((await asUser(db,'employee',tx=>tx.query('select * from expense_item where claim_id=$1',[c.id]))).rows.length,1);
 assert.equal((await asUser(db,'employee',tx=>tx.query('select * from expense_migration_batch'))).rows.length,0);
 for(const role of ['employee','leader','admin','ceo','expense']){
  await assert.rejects(asUser(db,role,tx=>tx.query('select rollback_expense_migration($1)',[legacyBatch])));
  await assert.rejects(asUser(db,role,tx=>tx.query("select apply_expense_migration($1,$2,$3,'x',$4)",[legacyBatch,'c'.repeat(64),'d'.repeat(64),JSON.stringify([legacyRecord])])));
 }
 for(const action of ['LOCK','PAY'])await assert.rejects(asUser(db,'admin',tx=>tx.query('select manage_expense_claim($1,1,$2)',[c.id,action])));
 await assert.rejects(asUser(db,'employee',tx=>tx.query("select submit_expense_claim($1,1,'x')",[c.id])));
 await assert.rejects(asUser(db,'employee',tx=>tx.query("select reserve_expense_attachment($1,'test.pdf','application/pdf',10)",[c.id])));
 await db.query('select rollback_expense_migration($1)',[legacyBatch]);await db.query('select rollback_expense_migration($1)',[legacyBatch]);
 assert.deepEqual((await db.query('select to_jsonb(c) v from expense_claim c order by id')).rows,before);
 assert.equal((await db.query('select * from expense_migration_batch where rolled_back_at is not null')).rows.length,1);
 await assert.rejects(apply(db));
 }finally{await db.close();}
});
test('legacy validation is atomic, conflicts never overwrite; fractional and invented dates rejected; changed target blocks rollback',async()=>{
 const db=await legacyExpenseDatabase();try{
 for(const bad of [{amount:'1.5',original_amount:'1.5'},{usage_date:'2026-02-01'},{employee_id:null},{source_key:'bad'},{expense_type:'FAKE'}]){
  await assert.rejects(apply(db,[legacyRecord,{...legacyRecord,source_key:'e'.repeat(64),...bad}]));
  assert.equal((await db.query('select * from expense_migration_batch')).rows.length,0);
 }
 await db.query("insert into expense_claim(employee_id,usage_month) values($1,'2026-03-01')",[legacyRecord.employee_id]);
 await assert.rejects(apply(db,[{...legacyRecord,month:'2026-03-01'}]),/EXISTING_CLAIM_CONFLICT/);
 await assert.rejects(db.query('update expense_item set usage_date=null where claim_id=$1',[claimId]),/expense_normal_required/);
 await assert.rejects(apply(db,[legacyRecord,legacyRecord]));
 assert.equal((await db.query('select * from expense_migration_batch')).rows.length,0);
 await apply(db);await db.query("update expense_item set notes='changed' where legacy_source is not null");
 await assert.rejects(apply(db),/TARGET_CHANGED/);await assert.rejects(db.query('select rollback_expense_migration($1)',[legacyBatch]),/TARGET_CHANGED/);
 assert.equal((await db.query('select * from expense_claim where migration_batch_id=$1',[legacyBatch])).rows.length,1);
 }finally{await db.close();}
});

const batch2='11111111-1111-4111-8111-111111114602',batch3='11111111-1111-4111-8111-111111114603';
/** runBatch: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
const runBatch=(db:Awaited<ReturnType<typeof legacyExpenseDatabase>>,id:string,records:unknown[])=>db.query('select apply_expense_migration($1,$2,$3,$4,$5) result',[id,'c'.repeat(64),'d'.repeat(64),'TEST approved subset',JSON.stringify(records)]);
test('partial batches share a legacy month; dedup is global; rollback removes only owned rows; new approved reimport',async()=>{
 const db=await legacyExpenseDatabase();try{
 const before=(await db.query('select to_jsonb(c) v from expense_claim c order by id')).rows;
 await apply(db);
 const next={...legacyRecord,source_key:'b'.repeat(64),source_row:3,amount:'0',original_amount:'0'};
 await runBatch(db,batch2,[next]);await apply(db);await runBatch(db,batch2,[next]);
 assert.equal((await db.query("select * from expense_claim where status='LEGACY'")).rows.length,1);
 assert.equal((await db.query('select * from expense_item where legacy_source is not null')).rows.length,2);
 await assert.rejects(runBatch(db,batch3,[legacyRecord]),/SOURCE_ROW_ALREADY/);
 await assert.rejects(runBatch(db,batch3,[{...legacyRecord,amount:'1200',original_amount:'1200'}]),/SOURCE_ROW_ALREADY/);
 const remaining=(await db.query("select to_jsonb(i) v from expense_item i where legacy_source->>'batch_id'=$1",[batch2])).rows;
 await db.query('select rollback_expense_migration($1)',[legacyBatch]);
 assert.deepEqual((await db.query("select to_jsonb(i) v from expense_item i where legacy_source->>'batch_id'=$1",[batch2])).rows,remaining);
 await runBatch(db,batch2,[next]);
 await assert.rejects(runBatch(db,batch3,[legacyRecord]),/REIMPORT_APPROVAL/);
 await runBatch(db,batch3,[{...legacyRecord,reimport_from_batch:legacyBatch}]);
 await db.query('select rollback_expense_migration($1)',[batch2]);
 await runBatch(db,batch3,[{...legacyRecord,reimport_from_batch:legacyBatch}]);
 await db.query('select rollback_expense_migration($1)',[batch3]);
 assert.deepEqual((await db.query('select to_jsonb(c) v from expense_claim c order by id')).rows,before);
 assert.equal((await db.query('select * from expense_migration_batch where rolled_back_at is not null')).rows.length,3);
 }finally{await db.close();}
});
test('explicit per-row rounding and zero evidence; ordinary zero rejected; original immutable in manifest',async()=>{
 const db=await legacyExpenseDatabase();try{
 await assert.rejects(apply(db,[{...legacyRecord,amount:'2',original_amount:'1.5'}]),/AMOUNT_POLICY/);
 await assert.rejects(apply(db,[{...legacyRecord,amount:'2',original_amount:'1.5',rounding_policy:'TRUNCATE'}]),/AMOUNT_POLICY/);
 await assert.rejects(apply(db,[{...legacyRecord,amount:'0',original_amount:'-0.1',rounding_policy:'CEILING'}]),/AMOUNT_POLICY/);
 await assert.rejects(db.query('update expense_item set amount=0 where claim_id=$1',[claimId]),/expense_item_amount_check/);
 await apply(db,[{...legacyRecord,amount:'2',original_amount:'1.500000000000000001',rounding_policy:'HALF_UP'}, {...legacyRecord,source_key:'b'.repeat(64),amount:'0',original_amount:'0'}]);
 assert.deepEqual((await db.query("select amount,legacy_source->>'original_amount' original from expense_item where legacy_source is not null order by amount")).rows,[{amount:0,original:'0'},{amount:2,original:'1.500000000000000001'}]);
 assert.equal((await db.query("select * from expense_claim where status in ('SUBMITTED','PAID','LOCKED') and migration_batch_id is not null")).rows.length,0);
 }finally{await db.close();}
});
test('deferred project link is owner-only, audited, replay-safe and preserves source; rollback retains events',async()=>{
 const db=await legacyExpenseDatabase();try{
 await apply(db);const item=(await db.query<{id:string}>('select id from expense_item where legacy_source is not null')).rows[0].id;
 const project=(await db.query<{id:string}>('select id from project limit 1')).rows[0].id;
 for(const role of ['employee','leader','admin','ceo','expense'])await assert.rejects(asUser(db,role,tx=>tx.query("select link_legacy_expense_project($1,$2,'test')",[item,project])));
 for(const role of ['anon','service_role'])await assert.rejects(db.transaction(async tx=>{await tx.exec('set local role '+role);await tx.query("select link_legacy_expense_project($1,$2,'test')",[item,project]);}));
 const before=(await db.query('select legacy_source from expense_item where id=$1',[item])).rows;
 await db.query("select link_legacy_expense_project($1,$2,'TEST reviewed')",[item,project]);
 await db.query("select link_legacy_expense_project($1,$2,'TEST reviewed')",[item,project]);
 assert.deepEqual((await db.query('select legacy_source from expense_item where id=$1',[item])).rows,before);
 assert.equal((await db.query('select * from expense_migration_project_event')).rows.length,1);
 await assert.rejects(db.query("update expense_migration_project_event set reason='changed'"),/APPEND_ONLY/);
 await apply(db);await db.query('select rollback_expense_migration($1)',[legacyBatch]);
 assert.equal((await db.query('select * from expense_migration_project_event')).rows.length,1);
 }finally{await db.close();}
});
