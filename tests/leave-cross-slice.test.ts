/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:crypto, ./leave-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {leaveDatabase} from './leave-fixture';
import {asUser,personId} from './domain-fixture';
import {colleagueId} from './project-fixture';

test('combined source ledger, carryover and weekend reviews preserve grant authority and exact deductions',async()=>{
 const db=await leaveDatabase();try{
 for(const file of ['20261124221310_leave_holiday_calendar.sql','20261125132957_leave_sources_and_birthday.sql','20261125133312_carryover_review.sql','20261125133519_weekend_work_evidence.sql','20261125235641_leave_validity_review.sql'])await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
 await db.exec("create or replace function public.leave_today() returns date language sql stable as $$select date '2026-11-30'$$");
 const version=(await asUser(db,'admin',tx=>tx.query<{s:{version:number}}>('select leave_summary($1,2026) s',[personId]))).rows[0].s.version;
 const source=randomUUID();await asUser(db,'admin',tx=>tx.query("select grant_leave_source($1,$2,2026,'SUBSTITUTE',1,'Verified synthetic source',$3)",[source,personId,version]));
 const beforeLedger=(await db.query('select * from leave_ledger order by id')).rows;
 const beforeValidity=(await db.query('select * from leave_source_validity order by source_id')).rows;
 const beforeSources=(await db.query('select * from leave_source order by id')).rows;
 const candidate=(await asUser(db,'admin',tx=>tx.query<{id:string}>("select capture_carryover_evidence($1,2026,'NOV30_SNAPSHOT',null,null,0,false) id",[personId]))).rows[0].id;
 await asUser(db,'admin',tx=>tx.query("select review_carryover_candidate($1,1,'CONFIRMED','Candidate evidence only')",[candidate]));
 const work=randomUUID();await asUser(db,'employee',tx=>tx.query("select submit_weekend_work($1,'2026-11-29',540,1080,60,null,'Synthetic Sunday evidence')",[work]));
 await asUser(db,'leader',tx=>tx.query("select decide_weekend_work($1,1,'APPROVED')",[work]));
 await asUser(db,'leader',tx=>tx.query("select decide_weekend_work($1,1,'APPROVED')",[work]));
 // Reviewer authority is not grant authority, even after successful evidence review.
 await assert.rejects(()=>asUser(db,'leader',tx=>tx.query("select grant_leave_source($1,$2,2026,'SUBSTITUTE',1,'Forged automatic grant',$3)",[randomUUID(),personId,version+1])),/Denied/);
 await assert.rejects(()=>asUser(db,'leader',tx=>tx.query("select review_carryover_candidate($1,2,'CONFIRMED','Forged cross-scope review')",[candidate])),/FORBIDDEN/);
 assert.deepEqual((await db.query('select * from leave_ledger order by id')).rows,beforeLedger);
 assert.deepEqual((await db.query('select * from leave_source order by id')).rows,beforeSources);
 assert.deepEqual((await db.query('select * from leave_source_validity order by source_id')).rows,beforeValidity);
 for(const table of ['leave_source','leave_carryover_case','weekend_work'])assert.equal((await asUser(db,'expense',tx=>tx.query(`select id from ${table} where employee_id=$1`,[personId]))).rows.length,0);
 assert.equal((await asUser(db,'employee',tx=>tx.query('select * from leave_carryover_evidence where case_id=$1',[candidate]))).rows.length,0);
 await assert.rejects(()=>asUser(db,'employee',tx=>tx.query('select leave_sources($1,2026)',[colleagueId])),/Denied/);
 // Only a separately requested and approved leave consumes the real source.
 const request=randomUUID();await asUser(db,'employee',tx=>tx.query("select submit_leave_benefit($1,'2026-11-30','2026-11-30','FULL_DAY','Synthetic annual request','',1,'ANNUAL','')",[request]));
 await asUser(db,'leader',tx=>tx.query("select review_leave($1,'APPROVED','Approved actual leave')",[JSON.stringify([{id:request,version:1}])]));
 const deductions=(await db.query<{source_id:string;amount_delta:string}>("select source_id,amount_delta from leave_ledger where request_id=$1 and event_type='DEDUCTION'",[request])).rows;
 assert.deepEqual(deductions,[{source_id:source,amount_delta:'-1.0'}]);
 await asUser(db,'leader',tx=>tx.query("select review_leave($1,'CANCELLED','Exact source reversal')",[JSON.stringify([{id:request,version:2}])]));
 assert.equal((await db.query<{balance:string}>('select leave_source_balance($1) balance',[source])).rows[0].balance,'1.0');
 assert.equal((await db.query<{status:string}>('select status from weekend_work where id=$1',[work])).rows[0].status,'APPROVED');
 assert.equal((await db.query<{state:string}>('select state from leave_carryover_case where id=$1',[candidate])).rows[0].state,'CONFIRMED');
 }finally{await db.close();}
});
