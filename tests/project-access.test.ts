/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectDatabase} from './project-fixture';
import {asUser,personId} from './domain-fixture';
import {idFor,cases} from './e2e/fixtures';
import {can,CAPABILITIES,type Principal} from '../src/lib/permissions';
test('CEO-only official data and exact catalog projection retain own career without team or HR inheritance',async()=>{
 const db=await projectDatabase();
 try {
  await db.exec(readFileSync('supabase/migrations/20261130023630_project_career_access.sql','utf8'));
  for(const [name,entry] of Object.entries(cases)){if(entry.status==='INACTIVE'||!entry.roles.length)continue;await asUser(db,name,async tx=>{for(const capability of CAPABILITIES){const result=await tx.query<{allowed:boolean}>('select has_app_capability($1) allowed',[capability]);assert.equal(result.rows[0].allowed,can({id:idFor(name),name,roles:entry.roles,grants:entry.capabilities||[]},capability),name+capability);}});}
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
