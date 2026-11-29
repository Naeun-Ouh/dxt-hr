import test from 'node:test';
import assert from 'node:assert/strict';
import {legacyExpenseDatabase,legacyBatch,legacyRecord} from './legacy-expense-fixture';
import {asUser} from './domain-fixture';
import {claimId} from './expense-fixture';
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
