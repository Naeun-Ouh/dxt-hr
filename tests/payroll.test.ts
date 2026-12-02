/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:crypto, ./contracts-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 합성 급여만으로 분리 권한·불변 이력·중복 집계를 검증한다. 실제 지급이나 원본 이관은 없다. */
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {randomUUID} from 'node:crypto';
import {contractsDatabase} from './contracts-fixture';import {asUser,personId,ring} from './domain-fixture';import {idFor} from './e2e/fixtures';import {encryptValue} from '../src/lib/employees/encryption';import {validatePayroll,payrollSummary} from '../src/lib/payroll/validation';import {can,type Principal} from '../src/lib/permissions';import type {PayrollView} from '../src/lib/payroll/types';
/** fixture: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
async function fixture(){const db=await contractsDatabase();await db.exec(readFileSync('supabase/migrations/20261201131129_payroll_records.sql','utf8'));const policy=readFileSync('supabase/migrations/20261202100419_owner_policy_completion.sql','utf8');await db.exec(policy.slice(policy.indexOf('create or replace function public.has_payroll_capability'),policy.indexOf('-- 직책')));return db;}
const base={id:randomUUID(),employee:personId,period:'2026-12',kind:'PAYROLL',status:'VERIFIED',source:'TEST-12',gross:'3000000',paid:'2800000',paidDate:'2026-12-15',effectiveDate:'',reason:'합성 원본 확인',reference:'TEST sheet row 1',included:'',previous:''};
test('payroll unknown is not zero; gross, cash and included bonus do not double count',()=>{
 assert.equal(validatePayroll({...base,status:'REVIEW',gross:'',paid:'',paidDate:''}).values.gross,null);
 for(const edit of [{gross:'1.1'},{gross:'wrong'},{paidDate:''},{period:'2026-13'},{status:'VERIFIED',gross:''},{kind:'SALARY_CHANGE'},{included:randomUUID(),kind:'PAYROLL'},{included:randomUUID(),kind:'BONUS'}])assert.throws(()=>validatePayroll({...base,...edit}));
 const p=validatePayroll(base);const r={id:p.id,supersedes:null,status:p.status,kind:p.kind,included_in:null,values:p.values} as PayrollView;
 assert.deepEqual(payrollSummary([r,{...r,id:randomUUID(),kind:'BONUS',included_in:r.id},{...r,id:randomUUID(),kind:'SALARY_CHANGE'}]),{gross:3000000,paid:2800000,unconfirmed:0,missingPaid:0});
 assert.equal(payrollSummary([r,{...r,id:randomUUID(),supersedes:r.id,status:'VOID'}]).gross,0);
 const ceo:Principal={id:'test',name:'test',roles:['CEO'],grants:[]};assert.equal(can(ceo,'PAYROLL_READ'),true);assert.equal(can({...ceo,grants:['PAYROLL_READ']},'PAYROLL_READ'),true);
});
test('payroll DB blocks every ungranted role, direct mutation, forged links; preserves corrections and replay',async()=>{
 const db=await fixture();try{
 const id=randomUUID(),cipher=encryptValue(JSON.stringify(validatePayroll(base).values),`${id}:payroll`,ring);
 const args=[id,personId,'2026-12-01','PAYROLL','TEST-12','VERIFIED',null,null,cipher];const sql='select record_payroll($1,$2,$3,$4,$5,$6,$7,$8,$9)';
 for(const role of ['employee','leader','admin','designated','expense','it','inactive']){await assert.rejects(asUser(db,role,tx=>tx.query(sql,args)),{code:'42501'});assert.equal((await asUser(db,role,tx=>tx.query('select * from payroll_record'))).rows.length,0);}
 await db.query("update app_memberships set capabilities=array['PAYROLL_READ','PAYROLL_MANAGE'] where user_id=$1",[idFor('ceo')]);
 await asUser(db,'ceo',tx=>tx.query(sql,args));await asUser(db,'ceo',tx=>tx.query(sql,args));assert.equal((await db.query('select * from payroll_record')).rows.length,1);
 await assert.rejects(asUser(db,'ceo',tx=>tx.query(sql,[randomUUID(),...args.slice(1)])),{code:'23505'});
 const correction=[randomUUID(),...args.slice(1)];correction[7]=id;await asUser(db,'ceo',tx=>tx.query(sql,correction));
 await assert.rejects(asUser(db,'ceo',tx=>tx.query(sql,[randomUUID(),...correction.slice(1)])),{code:'40001'});
 await assert.rejects(asUser(db,'ceo',tx=>tx.query('delete from payroll_record')),{code:'42501'});await assert.rejects(db.query('update payroll_record set source_reference=\'changed\''));
 const bonus=[randomUUID(),personId,'2026-11-01','BONUS','B1','REVIEW',id,null,cipher];await assert.rejects(asUser(db,'ceo',tx=>tx.query(sql,bonus)),/INVALID_PAYROLL_LINK/);
 await db.query("update app_memberships set capabilities=array['PAYROLL_READ','PAYROLL_MANAGE'] where user_id=$1",[idFor('admin')]);assert.equal((await asUser(db,'admin',tx=>tx.query('select * from payroll_record'))).rows.length,0);await assert.rejects(asUser(db,'admin',tx=>tx.query(sql,bonus)),{code:'42501'});
 await assert.rejects(db.transaction(async tx=>{await tx.exec('set local role anon');await tx.query(sql,args);}));
 assert.equal((await db.query("select * from audit_log where entity_type='payroll_record'")).rows.length,2);
 }finally{await db.close();}
});
