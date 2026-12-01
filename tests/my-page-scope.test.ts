/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 로그인한 직원의 업무 현황.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:crypto, ./asset-transfer-fixture, ./domain-fixture, ./project-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 로그인한 직원의 업무 현황: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {assetTransferDatabase} from './asset-transfer-fixture';
import {asUser,personId} from './domain-fixture';
import {colleagueId} from './project-fixture';
import {idFor} from './e2e/fixtures';
import {assetValues} from './asset-fixture';
test('self identity and asset/contract scopes remain narrow for personal views and explicit for managers',async()=>{
 const db=await assetTransferDatabase();try{
 for(const role of ['employee','leader']){
  assert.equal((await asUser(db,role,tx=>tx.query('select id from asset where current_holder_id=$1',[colleagueId]))).rows.length,0);
  assert.equal((await asUser(db,role,tx=>tx.query('select id from employment_contract where employee_id=$1',[colleagueId]))).rows.length,0);
  assert.equal((await asUser(db,role,tx=>tx.query('select id from expense_claim where employee_id=$1',[colleagueId]))).rows.length,0);
 }
 const published=randomUUID(),draft=randomUUID(),future=randomUUID();
 for(const [id,title,date] of [[published,'Home published','2020-01-01'],[draft,'Home draft',null],[future,'Home future','2099-01-01']])await db.query('insert into announcement(id,title,body,author_id,author_name,published_at) values($1,$2,$3,$4,$5,$6)',[id,title,'Body must not be selected',idFor('admin'),'Admin',date]);
 for(const role of ['employee','leader','admin','ceo']){
  const visible=await asUser(db,role,tx=>tx.query<{id:string}>('select id,title,published_at from announcement where published_at<=now() order by published_at desc,id desc limit 3'));
  assert(visible.rows.some(r=>r.id===published));assert(!visible.rows.some(r=>r.id===draft||r.id===future));assert(visible.rows.every(r=>!('body' in r)));
 }
 const own=randomUUID(),asset=randomUUID();await db.transaction(async tx=>{await tx.query("insert into employee(id,name,company_email,title,hire_date,auth_user_id) values($1,'Synthetic admin','own-admin@example.test','관리자','2025-01-01',$2)",[own,idFor('admin')]);await tx.query("insert into employee_role(employee_id,role) values($1,'EMPLOYEE')",[own]);});
 await asUser(db,'admin',tx=>tx.query('select save_asset($1,$2,0)',[asset,{...assetValues,current_holder_id:own,serial_number:'ADMIN-OWN-SYNTHETIC'}]));
 const rows=await asUser(db,'admin',tx=>tx.query<{id:string}>('select id from asset where current_holder_id=current_employee_id()'));assert.deepEqual(rows.rows,[{id:asset}]);
 assert.equal((await asUser(db,'admin',tx=>tx.query('select id from asset where current_holder_id=$1',[personId]))).rows.length,1);
 assert.equal((await asUser(db,'admin',tx=>tx.query('select id from employment_contract where employee_id=current_employee_id()'))).rows.length,0);
 assert.equal((await asUser(db,'admin',tx=>tx.query('select id from employment_contract'))).rows.length,2);
 assert.equal((await asUser(db,'admin',tx=>tx.query<{id:string}>('select current_employee_id() id'))).rows[0].id,own);
 assert.equal((await asUser(db,'admin',tx=>tx.query('select id from expense_claim where employee_id=current_employee_id()'))).rows.length,0);
 assert((await asUser(db,'admin',tx=>tx.query('select id from expense_claim'))).rows.length>=2);
 }finally{await db.close();}
});
