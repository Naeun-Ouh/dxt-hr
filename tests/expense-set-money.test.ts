/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** #67 정정 집중 검증: Set 연결/공개 범위/소유권/마감/원본 보존 및 금액 숫자 Export. 합성 데이터만 사용한다. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';import ExcelJS from 'exceljs';
import {legacyExpenseDatabase} from './legacy-expense-fixture';import {asUser} from './domain-fixture';import {projectId,secondProjectId} from './project-fixture';import {claimId,otherClaimId,currentMonth,expenseValues} from './expense-fixture';
import {moneyValue,formatMoney,MONEY_EXCEL_FORMAT} from '../src/lib/money';import {vehicleAmount,assignmentStatus} from '../src/lib/expenses/project-set';import {exportWorkbook} from '../src/lib/expenses/workbook';import {commercialWorkbook} from '../src/lib/projects/commercial-excel';
/** fixture: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
async function fixture(){const db=await legacyExpenseDatabase();for(const name of ['20261130023630_project_career_access.sql','20261130023712_independent_career_profiles.sql','20261130023814_project_commercial_workspace.sql','20261130031901_project_document_verified_finalize.sql','202612010001_master_review_crud.sql','20261202031854_expense_set_project_money.sql'])await db.exec(readFileSync('supabase/migrations/'+name,'utf8'));return db;}
test('exact money formatting distinguishes null/zero, rejects malformed paste, preserves original decimal and ten-won policy',()=>{
 assert.equal(formatMoney(null),'미확정');assert.equal(formatMoney(0),'0');assert.equal(formatMoney('123456789012.1200'),'123,456,789,012.1200');assert.equal(formatMoney('-1234.50'),'-1,234.50');
 for(const text of ['12,34','1e6','1,000abc','1.2.3','=SUM(1)','-100'])assert.equal(moneyValue(text),null,text);
 assert.equal(moneyValue('273,218'),'273218');assert.equal(moneyValue(''),'');assert.equal(vehicleAmount('FUEL',273218,1),273210);assert.equal(vehicleAmount('TOLL',273218,1),273218);assert.equal(assignmentStatus({id:projectId,name:'TEST',periods:[{start:'2026-01-01',end:'2026-01-31'}]},'2026-02-01'),'OUTSIDE');
});
test('Set setting is atomic, public catalog only, no row project rewriting, owner/lock/version checks stay enforced',async()=>{
 const db=await fixture();try{
 const items=[expenseValues];
 const save=(related:boolean,project:string|null,version=1,who='employee',claim=claimId,rows:unknown[]=items)=>asUser(db,who,tx=>tx.query<Record<string,unknown>>('select save_expense_set($1,$2,$3,$4,$5,$6,$7,$8)',[claim,currentMonth+'-01',version,JSON.stringify(rows),'[]','',related,project]));
 await assert.rejects(save(true,null),{code:'23514'});await assert.rejects(save(true,randomUUID()),{code:'23514'});await assert.rejects(save(true,projectId,1,'it'),{code:'42501'});await assert.rejects(save(true,projectId,1,'employee',otherClaimId),{code:'42501'});
 await db.query<Record<string,unknown>>('update project set catalog_visible=false where id=$1',[projectId]);await assert.rejects(save(true,projectId),{code:'23514'});
 const catalog=await asUser(db,'employee',tx=>tx.query<Record<string,unknown>>('select * from expense_project_options()'));assert(!catalog.rows.some((r)=>r.id===projectId));assert.deepEqual(Object.keys(catalog.rows[0]).sort(),['id','name','periods']);
 await save(true,secondProjectId);
 const ownerStatus=await asUser(db,'employee',tx=>tx.query<Record<string,unknown>>('select * from expense_assignment_status($1)',[claimId]));
 const managerStatus=await asUser(db,'expense',tx=>tx.query<Record<string,unknown>>('select * from expense_assignment_status($1)',[claimId]));
 assert.deepEqual(managerStatus.rows,ownerStatus.rows);assert.equal(ownerStatus.rows[0].status,'ASSIGNED');
 const stored=(await db.query<Record<string,unknown>>('select project_id,project_related,version from expense_claim where id=$1',[claimId])).rows[0];assert.equal(stored.project_id,secondProjectId);assert.equal(stored.project_related,true);
 assert.equal((await db.query<Record<string,unknown>>('select project_id from expense_item where id=$1',[expenseValues.id])).rows[0].project_id,null);
 await assert.rejects(save(false,null),{code:'40001'});
 await assert.rejects(save(false,null,Number(stored.version),'employee',claimId,[{...expenseValues,version:2,project_id:secondProjectId}]),{code:'23514'});
 await save(false,null,Number(stored.version),'employee',claimId,[{...expenseValues,version:2}]);assert.equal((await db.query<Record<string,unknown>>('select project_id from expense_claim where id=$1',[claimId])).rows[0].project_id,null);
 await db.query<Record<string,unknown>>("update expense_claim set status='PAID' where id=$1",[claimId]);await assert.rejects(save(true,secondProjectId,3),{code:'42501'});
 await assert.rejects(asUser(db,'it',tx=>tx.query<Record<string,unknown>>('select * from expense_assignment_status($1)',[claimId])),{code:'42501'});
 await db.exec('set role anon');await assert.rejects(db.query<Record<string,unknown>>('select * from expense_project_options()'),{code:'42501'});await db.exec('reset role');
 }finally{await db.close();}
});
test('fuel stores original calculation and validated ten-won claim without changing toll or historical rows',async()=>{
 const db=await fixture();try{const fuel={...expenseValues,id:randomUUID(),version:0,expense_type:'FUEL',account_category:'차량유지비',amount:273210,vehicle:{project_or_trip_name:'TEST',origin:'서울',destination:'TEST',one_way_amount:273218,trip_count:1}};
 const save=(row:unknown)=>asUser(db,'employee',tx=>tx.query<Record<string,unknown>>('select save_expense_items($1,$2,$3)',[claimId,JSON.stringify([row]),'']));
 await assert.rejects(save({...fuel,expense_type:'OTHER',vehicle:undefined,amount:1.5}),{code:'23514'});
 await assert.rejects(save({...fuel,amount:273218}),{code:'23514'});await save(fuel);
 const r=(await db.query<Record<string,unknown>>('select amount,raw_amount from expense_item where id=$1',[fuel.id])).rows[0];assert.equal(Number(r.amount),273210);assert.equal(Number(r.raw_amount),273218);
 await save({...fuel,id:randomUUID(),expense_type:'TOLL',amount:273218});
 assert.equal((await db.query<Record<string,unknown>>("select data_type from information_schema.columns where table_name='project_contract' and column_name='amount'")).rows[0].data_type,'numeric');
 }finally{await db.close();}
});
test('Excel keeps numeric money cells, grouped formats and a separate Set sheet',async()=>{
 const b=new ExcelJS.Workbook();await b.xlsx.load(await exportWorkbook([{'금액':271818,'편도금액':1000}], [{'제출 Set ID':'TEST','Set 프로젝트 ID':projectId}]) as never);assert.equal(b.getWorksheet('경비 내역')!.getCell('A2').value,271818);assert.equal(b.getWorksheet('경비 내역')!.getColumn(1).numFmt,MONEY_EXCEL_FORMAT);assert(b.getWorksheet('제출 Set'));
 const c=new ExcelJS.Workbook();await c.xlsx.load(await commercialWorkbook([{id:randomUUID(),version:0,title:'TEST',contract_date:null,amount:'123456.78',currency:'KRW',vat:'UNKNOWN',verification:'UNKNOWN',reference:null}],[],[]) as never);assert.equal(c.getWorksheet('계약')!.getCell('E2').value,123456.78);assert.equal(c.getWorksheet('계약')!.getColumn(5).numFmt,MONEY_EXCEL_FORMAT);
});
