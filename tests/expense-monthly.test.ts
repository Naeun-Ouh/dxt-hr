/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, ./expense-monthly-fixture, ./domain-fixture, ./expense-fixture.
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
import {monthlyExpenseDatabase} from './expense-monthly-fixture';
import {asUser} from './domain-fixture';
import {claimId,otherClaimId,receiptId,otherReceiptId,itemId,expenseValues,currentMonth} from './expense-fixture';
/** reserve: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
const reserve=(db:Awaited<ReturnType<typeof monthlyExpenseDatabase>>,claim=claimId,user='employee',size=20)=>asUser(db,user,tx=>tx.query<{id:string}>("select reserve_expense_attachment($1,'monthly.pdf','application/pdf',$2) id",[claim,size]));
test('monthly submission needs one ready file, not per-item links; removal preserves legacy references and revokes download',async()=>{
 const db=await monthlyExpenseDatabase();try{
  await asUser(db,'employee',tx=>tx.query('select remove_expense_attachment($1,$2)',[claimId,receiptId]));
  assert.equal((await db.query<{attachment_id:string}>('select attachment_id from expense_item where id=$1',[itemId])).rows[0].attachment_id,receiptId);
  await asUser(db,'employee',async tx=>{assert.equal((await tx.query('select * from expense_attachment where id=$1',[receiptId])).rows.length,0);assert.equal((await tx.query('select * from storage.objects where name=$1',[claimId+'/'+receiptId])).rows.length,0);});
  await assert.rejects(asUser(db,'employee',tx=>tx.query("select submit_expense_claim($1,1,'')",[claimId])));
  const id=(await reserve(db)).rows[0].id;
  await assert.rejects(asUser(db,'employee',tx=>tx.query('select finish_expense_attachment($1)',[id])));
  await asUser(db,'employee',tx=>tx.query("insert into storage.objects(bucket_id,name,metadata) values('expense-evidence',$1,'{\"size\":20,\"mimetype\":\"application/pdf\"}')",[claimId+'/'+id]));
  await asUser(db,'employee',tx=>tx.query('select finish_expense_attachment($1)',[id]));
  await asUser(db,'employee',tx=>tx.query("select save_expense_grid($1,$2,1,$3,'[]','')",[claimId,currentMonth+'-01',JSON.stringify([{...expenseValues,attachment_id:''}])]));
  await asUser(db,'employee',tx=>tx.query("select submit_expense_claim($1,2,'')",[claimId]));
  assert.equal((await db.query<{attachment_id:string|null}>('select attachment_id from expense_item where id=$1',[itemId])).rows[0].attachment_id,null);
  await reserve(db); // SUBMITTED edit window remains open
 }finally{await db.close();}
});
test('monthly files reject cross-user list/download/reserve/finalize/remove/move and anonymous RPC/storage access',async()=>{
 const db=await monthlyExpenseDatabase();try{
  await asUser(db,'employee',async tx=>{assert.equal((await tx.query('select * from expense_attachment where claim_id=$1',[otherClaimId])).rows.length,0);assert.equal((await tx.query('select * from storage.objects where name=$1',[otherClaimId+'/'+otherReceiptId])).rows.length,0);});
  await assert.rejects(reserve(db,otherClaimId));
  await assert.rejects(asUser(db,'employee',tx=>tx.query('select finish_expense_attachment($1)',[otherReceiptId])));
  for(const claim of [claimId,otherClaimId])await assert.rejects(asUser(db,'employee',tx=>tx.query('select remove_expense_attachment($1,$2)',[claim,otherReceiptId])));
  await assert.rejects(asUser(db,'employee',tx=>tx.query('update expense_attachment set claim_id=$1 where id=$2',[claimId,otherReceiptId])));
  await assert.rejects(asUser(db,'employee',tx=>tx.query("insert into storage.objects(bucket_id,name,metadata) values('expense-evidence',$1,'{}')",[otherClaimId+'/forged'])));
  for(const sql of ["select reserve_expense_attachment('"+claimId+"','x.pdf','application/pdf',20)","select finish_expense_attachment('"+receiptId+"')","select remove_expense_attachment('"+claimId+"','"+receiptId+"')","insert into storage.objects(bucket_id,name) values('expense-evidence','anon')","delete from expense_attachment"]){await assert.rejects(db.transaction(async tx=>{await tx.exec('set local role anon');await tx.exec(sql);}));}
  for(const user of ['leader','it','expense','admin','ceo'])await assert.rejects(reserve(db,claimId,user));
  assert.equal((await db.query<{public:boolean}>("select public from storage.buckets where id='expense-evidence'")).rows[0].public,false);
 }finally{await db.close();}
});
test('attachment reserve/finalize/remove and direct storage writes stop at lock/payment cutoff, inclusive Seoul payment day',async()=>{
 const db=await monthlyExpenseDatabase();try{
  await db.exec(`create or replace function public.expense_today() returns date language sql stable as $$select '${currentMonth}-15'::date$$`);
  await db.query("update expense_claim set status='SUBMITTED',payment_date=$1 where id=$2",[currentMonth+'-15',claimId]);
  const id=(await reserve(db)).rows[0].id;
  for(const setting of ["payment_date=public.expense_today()-1","payment_date=public.expense_today(),locked_at=now()","locked_at=null,status='LOCKED'","status='PAID'"]){
   await db.exec(`update expense_claim set ${setting} where id='${claimId}'`);
   await assert.rejects(reserve(db));
   await assert.rejects(asUser(db,'employee',tx=>tx.query('select finish_expense_attachment($1)',[id])));
   await assert.rejects(asUser(db,'employee',tx=>tx.query('select remove_expense_attachment($1,$2)',[claimId,receiptId])));
   await assert.rejects(asUser(db,'employee',tx=>tx.query("insert into storage.objects(bucket_id,name,metadata) values('expense-evidence',$1,'{\"size\":20,\"mimetype\":\"application/pdf\"}')",[claimId+'/'+id])));
   assert.equal((await asUser(db,'employee',tx=>tx.query('delete from storage.objects where name=$1 returning id',[claimId+'/'+receiptId]))).rows.length,0);
  }
 }finally{await db.close();}
});
test('claim reservation count/total caps include pending files; removed reservations cannot finalize or upload',async()=>{
 const db=await monthlyExpenseDatabase();try{
  const ids:string[]=[];for(let i=0;i<19;i++)ids.push((await reserve(db)).rows[0].id);
  await assert.rejects(reserve(db));
  const removed=ids[0];await asUser(db,'employee',tx=>tx.query('select remove_expense_attachment($1,$2)',[claimId,removed]));
  await reserve(db);
  await assert.rejects(asUser(db,'employee',tx=>tx.query('select finish_expense_attachment($1)',[removed])));
  await assert.rejects(asUser(db,'employee',tx=>tx.query("insert into storage.objects(bucket_id,name,metadata) values('expense-evidence',$1,'{}')",[claimId+'/'+removed])));
  await db.query('update expense_attachment set deleted_at=now() where claim_id=$1',[claimId]);
  for(let i=0;i<10;i++)await reserve(db,claimId,'employee',10485760);
  await assert.rejects(reserve(db));
 }finally{await db.close();}
});
