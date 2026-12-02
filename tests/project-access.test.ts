/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, ./project-fixture, ./domain-fixture, ./e2e/fixtures.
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
import {legacyExpenseDatabase} from './legacy-expense-fixture';
import {asUser,personId} from './domain-fixture';
import {idFor,cases} from './e2e/fixtures';
import {can,CAPABILITIES,type Principal} from '../src/lib/permissions';
test('CEO-only official data and exact catalog projection retain own career without team or HR inheritance',async()=>{
 const db=await legacyExpenseDatabase();
 try {
  // 현재 앱 권한과 비교하므로 이전 정책만 적용한 DB가 아닌 최신 통합 정책을 사용한다.
  for(const name of ['20261130023630_project_career_access.sql','20261130023712_independent_career_profiles.sql','20261130023814_project_commercial_workspace.sql','20261130031901_project_document_verified_finalize.sql','202612010001_master_review_crud.sql','20261201131129_payroll_records.sql','20261202031854_expense_set_project_money.sql','20261202100419_owner_policy_completion.sql'])await db.exec(readFileSync('supabase/migrations/'+name,'utf8'));
  for(const [name,entry] of Object.entries(cases)){if(entry.status==='INACTIVE'||!entry.roles.length)continue;await asUser(db,name,async tx=>{for(const capability of CAPABILITIES){const result=await tx.query<{allowed:boolean}>(capability.startsWith('PAYROLL_')?'select has_payroll_capability($1) allowed':'select has_app_capability($1) allowed',[capability]);assert.equal(result.rows[0].allowed,can({id:idFor(name),name,roles:entry.roles,grants:entry.capabilities||[]},capability),name+capability);}});}
  for(const name of ['employee','leader','admin','designated','expense','it'])await asUser(db,name,async tx=>{
   assert.equal((await tx.query('select * from project')).rows.length,0,name);
   assert.equal((await tx.query('select * from project_assignment')).rows.length,0,name);
   assert.equal((await tx.query('select * from project_extension')).rows.length,0,name);
   const catalog=(await tx.query<{id:string;name:string}>('select * from project_catalog()')).rows;
   assert.equal(catalog.length,2);assert.deepEqual(Object.keys(catalog[0]).sort(),['id','name']);
   assert.equal((await tx.query<{allowed:boolean}>("select has_app_capability('PROJECT_MANAGE') allowed")).rows[0].allowed,false);
  });
  await asUser(db,'ceo',async tx=>assert.equal((await tx.query('select * from project_assignment')).rows.length,4));
  await asUser(db,'employee',async tx=>assert.equal((await tx.query('select * from career')).rows.length,1));
  for(const name of ['leader','admin','designated','ceo'])await asUser(db,name,async tx=>assert.equal((await tx.query('select * from career')).rows.length,0));
  await db.query("update app_memberships set capabilities=array['CAREER_PROFILE_READ'] where user_id=$1",[idFor('admin')]);
  await asUser(db,'admin',async tx=>{assert.equal((await tx.query('select * from career')).rows.length,3);assert.equal((await tx.query('select * from project_assignment')).rows.length,0);});
  await db.exec('set role anon');await assert.rejects(db.query('select * from project_catalog()'));await db.exec('reset role');
 }finally{await db.close();}
});
test('explicit career grants do not imply official project access or another career capability',()=>{
 const p:Principal={id:personId,name:'Synthetic',roles:['ADMIN'],grants:['CAREER_PROFILE_READ']};
 assert(can(p,'CAREER_PROFILE_READ'));for(const cap of ['PROJECT_MANAGE','CAREER_PROFILE_EXPORT','CAREER_PROFILE_MANAGE'] as const)assert(!can(p,cap));
});
