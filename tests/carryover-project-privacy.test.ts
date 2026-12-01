/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 공식 투입 근거에 따른 이월 대상 검토.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, node:crypto, ./leave-benefits-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 공식 투입 근거에 따른 이월 대상 검토: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {benefitDatabase} from './leave-benefits-fixture';
import {asUser,personId} from './domain-fixture';
import {colleagueId} from './project-fixture';

test('WP0 carryover projections preserve management but never disclose official project evidence to nonCEO',async()=>{
 const db=await benefitDatabase();try{
 for(const f of ['20261130023630_project_career_access.sql','20261130024251_carryover_private_project_projection.sql'])await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
 await db.exec("create or replace function public.leave_today() returns date language sql stable as $$select date '2026-11-30'$$");
 const ids:string[]=[];
 for(const employee of [personId,colleagueId])ids.push((await asUser(db,'admin',tx=>tx.query<{id:string}>("select capture_carryover_evidence($1,2026,'MANUAL_RECONCILIATION','restricted customer original','2027-02-20',0,true) id",[employee]))).rows[0].id);
 await asUser(db,'admin',tx=>tx.query("select review_carryover_candidate($1,1,'CONFIRMED','restricted customer review')",[ids[0]]));
 for(const role of ['employee','leader','admin','expense','it']){
  for(const table of ['leave_carryover_case','leave_carryover_evidence','leave_carryover_review_event','leave_benefit_operation'])assert.equal((await asUser(db,role,tx=>tx.query('select * from '+table))).rows.length,0);
 }
 const own=(await asUser(db,'employee',tx=>tx.query<{employee_id:string;project_end:null;use_before_year_end:boolean}>('select * from carryover_cases()'))).rows;
 assert.equal(own.length,1);assert.equal(own[0].employee_id,personId);assert.equal(own[0].project_end,null);assert.equal(own[0].use_before_year_end,false);
 const managed=(await asUser(db,'admin',tx=>tx.query<{project_end:null}>('select * from carryover_cases(true)'))).rows;assert.equal(managed.length,2);assert.ok(managed.every(x=>x.project_end===null));
 assert.deepEqual((await asUser(db,'admin',tx=>tx.query<{snapshot:unknown}>('select snapshot from carryover_evidence()'))).rows.map(x=>x.snapshot),[{as_of:'2026-11-30'},{as_of:'2026-11-30'}]);
 assert.equal((await asUser(db,'admin',tx=>tx.query<{note:string}>('select note from carryover_reviews()'))).rows[0].note,'');
 for(const role of ['employee','leader','expense','it'])for(const fn of ['carryover_cases(true)','carryover_evidence()','carryover_reviews()','leave_benefit_operations()'])await assert.rejects(()=>asUser(db,role,tx=>tx.query('select * from '+fn)));
 assert.equal((await asUser(db,'ceo',tx=>tx.query('select * from leave_carryover_case'))).rows.length,2);
 assert.match(JSON.stringify((await asUser(db,'ceo',tx=>tx.query('select * from carryover_evidence()'))).rows),/restricted customer original/);
 // Existing historical plan stays immutable internally while manager receives only safe evidence.
 const source=(await db.query<{id:string}>('select id from leave_source where employee_id=$1 limit 1',[personId])).rows[0].id;
 await db.query("insert into leave_benefit_operation(id,employee_id,kind,case_id,from_source,to_source,days,plan,reason,actor_id) values($1,$2,'CARRYOVER',$3,$4,$4,1,$5,'restricted customer reason',(select user_id from app_memberships limit 1))",[randomUUID(),personId,ids[0],source,JSON.stringify({year:2027,details:{project_end:'2027-02-20',case_version:2}})]);
 const safe=(await asUser(db,'admin',tx=>tx.query<{plan:{details:Record<string,unknown>};reason:string}>('select * from leave_benefit_operations()'))).rows[0];assert.deepEqual(safe.plan.details,{case_version:2});assert.equal(safe.reason,'');
 assert.match(JSON.stringify((await db.query('select plan from leave_benefit_operation')).rows),/2027-02-20/);
 const definition=(await db.query<{d:string}>("select pg_get_functiondef('preview_leave_benefit(text,uuid,uuid)'::regprocedure) d")).rows[0].d;assert.doesNotMatch(definition,/'project_end',c.project_end/);
 for(const fn of ['carryover_cases(boolean)','carryover_evidence()','carryover_reviews()','leave_benefit_operations()'])assert.equal((await db.query<{v:boolean}>("select has_function_privilege('anon',$1,'execute') v",[fn])).rows[0].v,false);
 }finally{await db.close();}
});

test('sanitized carryover preview still applies, replays and reverses with unchanged source conservation',async()=>{
 const db=await benefitDatabase();try{
 for(const f of ['20261130023630_project_career_access.sql','20261130024251_carryover_private_project_projection.sql'])await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
 await db.exec("create or replace function public.leave_today() returns date language sql stable as $$select date '2026-12-01'$$");
 const id=(await asUser(db,'admin',tx=>tx.query<{id:string}>("select capture_carryover_evidence($1,2026,'MANUAL_RECONCILIATION','Synthetic dated project source','2027-02-28',0,true) id",[personId]))).rows[0].id;
 await asUser(db,'admin',tx=>tx.query("select review_carryover_candidate($1,1,'CONFIRMED','Synthetic confirmed')",[id]));
 const source=(await db.query<{id:string}>('select id from leave_source where employee_id=$1 and legacy',[personId])).rows[0].id;
 const before=(await db.query<{b:string}>('select leave_source_balance($1) b',[source])).rows[0].b;
 await db.exec("create or replace function public.leave_today() returns date language sql stable as $$select date '2027-01-04'$$");
 const pending=(await db.query<{id:string;version:number}>("select id,version from leave_request where employee_id=$1 and status='PENDING'",[personId])).rows;
 await asUser(db,'leader',tx=>tx.query("select review_leave($1,'REJECTED','')",[JSON.stringify(pending)]));
 const plan=(await asUser(db,'admin',tx=>tx.query<{p:{details:Record<string,unknown>}}>("select preview_leave_benefit('CARRYOVER',$1,$2) p",[id,source]))).rows[0].p;
 assert.equal(plan.details.project_end,undefined);
 const operation=randomUUID();const apply=()=>asUser(db,'admin',tx=>tx.query<{s:string}>('select apply_leave_benefit($1,$2,$3,true) s',[operation,JSON.stringify(plan),'Synthetic reconciliation complete']));
 const target=(await apply()).rows[0].s;assert.equal((await apply()).rows[0].s,target);
 assert.equal((await db.query<{b:string}>('select leave_source_balance($1) b',[target])).rows[0].b,before);
 const version=(await db.query<{version:number}>("select version from leave_account where employee_id=$1 and year=2027 and bucket='ANNUAL'",[personId])).rows[0].version;
 await asUser(db,'admin',tx=>tx.query('select reverse_leave_benefit($1,$2,$3)',[operation,version,'Synthetic paired correction']));
 assert.equal((await db.query<{b:string}>('select leave_source_balance($1) b',[source])).rows[0].b,before);
 }finally{await db.close();}
});
